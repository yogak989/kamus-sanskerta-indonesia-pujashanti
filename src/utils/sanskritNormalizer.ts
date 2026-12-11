import { DictionaryEntry } from '../types/dictionary';

/**
 * Normalisasi teks menggunakan Unicode NFD untuk menghapus diakritik IAST
 * (ā->a, ī->i, ū->u, ṛ->r, ś/ṣ->s, ṇ/ñ->n, ṭ->t, ḍ->d, ṃ->m, ḥ->h),
 * menghapus tanda baca, merapikan spasi, dan mengubah ke huruf kecil.
 */
export function normalizeIAST(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Menghapus diakritik secara 1-per-1 karakter tanpa mengubah spasi/tanda baca,
 * khusus digunakan oleh HighlightedText agar posisi indeks sorotan tetap akurat.
 */
export function stripDiacriticsPreserveLayout(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Pra-indeksasi SEKALI SAJA saat data kamus pertama kali dimuat ke memori browser.
 * Mencegah proses normalisasi string berulang pada ribuan entri saat pengguna mengetik.
 */
export function preindexEntries(entries: DictionaryEntry[]): DictionaryEntry[] {
  return entries.map((entry) => {
    const termsRaw = entry.termsRaw || entry.terms.join(' / ');
    return {
      ...entry,
      _normTerms: (entry.terms || []).map((t) => normalizeIAST(t)),
      _normTermsRaw: normalizeIAST(termsRaw),
      _normDefinition: normalizeIAST(entry.definition || ''),
      _normSearchKey: entry.searchKey ? normalizeIAST(entry.searchKey) : '',
      _letterUpper: (entry.letter || '').toUpperCase(),
    };
  });
}

/**
 * Membuat variasi token fonetik agar ejaan umum Nusantara/Inggris tetap cocok:
 * - "sh" -> "s" (shanti -> santi, krishna -> krsna, moksha -> moksa)
 * - "ch" -> "c" (chakra -> cakra)
 * - "w" <-> "v" (dewa <-> deva, swami <-> svami)
 */
export function getSearchTokens(input: string): string[] {
  const norm = normalizeIAST(input);
  if (!norm) return [];

  const tokens = new Set<string>();
  tokens.add(norm);

  if (norm.includes('sh')) {
    tokens.add(norm.replace(/sh/g, 's'));
  }
  if (norm.includes('ch')) {
    tokens.add(norm.replace(/ch/g, 'c'));
  }
  if (norm.includes('w')) {
    tokens.add(norm.replace(/w/g, 'v'));
  }
  if (norm.includes('v')) {
    tokens.add(norm.replace(/v/g, 'w'));
  }

  return Array.from(tokens);
}

export interface PreparedQuery {
  tokens: string[];
  wordBoundaryRegexes: RegExp[];
}

/**
 * Menyiapkan token dan RegExp kata utuh SEKALI saja sebelum iterasi array entri.
 */
export function prepareQuery(query: string): PreparedQuery | null {
  const clean = query.trim();
  if (!clean) return null;
  const tokens = getSearchTokens(clean);
  if (tokens.length === 0) return null;

  const wordBoundaryRegexes = tokens.map(
    (q) => new RegExp(`\\b${escapeRegExp(q)}\\b`, 'i')
  );
  return { tokens, wordBoundaryRegexes };
}

export interface MatchScore {
  score: number;
  matchedField: 'exact_term' | 'starts_term' | 'includes_term' | 'definition' | 'search_key' | 'none';
}

/**
 * Menghitung skor relevansi menggunakan properti pra-indeksasi (tanpa normalisasi ulang):
 * 1) Kecocokan persis istilah Sanskerta (Skor: 1000)
 * 2) Istilah Sanskerta diawali kata kunci (Skor: 500+)
 * 3) Istilah Sanskerta mengandung kata kunci (Skor: 250+)
 * 4) Kecocokan di dalam arti/definisi Bahasa Indonesia (Skor: 100+)
 * 5) Kecocokan di searchKey (Skor: 50)
 */
export function calculateRelevance(
  entry: DictionaryEntry,
  prepared: PreparedQuery | string
): MatchScore {
  const queryObj = typeof prepared === 'string' ? prepareQuery(prepared) : prepared;
  if (!queryObj) return { score: 0, matchedField: 'none' };

  const { tokens, wordBoundaryRegexes } = queryObj;
  let bestScore = 0;
  let bestField: MatchScore['matchedField'] = 'none';

  // Gunakan properti pra-indeksasi jika tersedia (fallback aman jika belum diindeks)
  const termNorms = entry._normTerms ?? entry.terms.map((t) => normalizeIAST(t));
  const rawTermNorm = entry._normTermsRaw ?? normalizeIAST(entry.termsRaw);
  const defNorm = entry._normDefinition ?? normalizeIAST(entry.definition);
  const searchKeyNorm = entry._normSearchKey ?? (entry.searchKey ? normalizeIAST(entry.searchKey) : '');

  for (let i = 0; i < tokens.length; i++) {
    const q = tokens[i];

    // 1. Kecocokan persis pada istilah Sanskerta
    for (let j = 0; j < termNorms.length; j++) {
      if (termNorms[j] === q) {
        return { score: 1000, matchedField: 'exact_term' };
      }
    }
    if (rawTermNorm === q) {
      return { score: 1000, matchedField: 'exact_term' };
    }

    // 2. Istilah Sanskerta diawali kata kunci
    for (let j = 0; j < termNorms.length; j++) {
      const term = termNorms[j];
      if (term.startsWith(q)) {
        const score = 500 + Math.max(0, 50 - (term.length - q.length));
        if (score > bestScore) {
          bestScore = score;
          bestField = 'starts_term';
        }
      }
    }

    // 3. Istilah Sanskerta mengandung kata kunci
    for (let j = 0; j < termNorms.length; j++) {
      const term = termNorms[j];
      if (term.includes(q)) {
        const score = 250 + Math.max(0, 30 - (term.length - q.length));
        if (score > bestScore) {
          bestScore = score;
          bestField = 'includes_term';
        }
      }
    }

    // 4. Kecocokan di dalam arti/definisi Bahasa Indonesia (prioritas di bawah istilah)
    if (defNorm.includes(q)) {
      const hasExactWord = wordBoundaryRegexes[i].test(defNorm);
      const score = 100 + (hasExactWord ? 40 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestField = 'definition';
      }
    }

    // 5. Kecocokan di searchKey
    if (searchKeyNorm && searchKeyNorm.includes(q)) {
      if (50 > bestScore) {
        bestScore = 50;
        bestField = 'search_key';
      }
    }
  }

  return { score: bestScore, matchedField: bestField };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Character metadata for the IAST virtual keyboard toolbar.
 */
export interface IastCharacter {
  char: string;
  upper: string;
  name: string;
  phonetic: string;
}

export const IAST_KEYBOARD_CHARS: IastCharacter[] = [
  { char: 'ā', upper: 'Ā', name: 'A Panjang', phonetic: 'a panjang (seperti "ayah")' },
  { char: 'ī', upper: 'Ī', name: 'I Panjang', phonetic: 'i panjang (seperti "pipi")' },
  { char: 'ū', upper: 'Ū', name: 'U Panjang', phonetic: 'u panjang (seperti "susu")' },
  { char: 'ṛ', upper: 'Ṛ', name: 'R Vokal', phonetic: 'r bersuara (seperti "ri" pada kṛṣṇa)' },
  { char: 'ṝ', upper: 'Ṝ', name: 'R Vokal Panjang', phonetic: 'r panjang' },
  { char: 'ḷ', upper: 'Ḷ', name: 'L Vokal', phonetic: 'l vokalik' },
  { char: 'ṃ', upper: 'Ṃ', name: 'Anusvāra', phonetic: 'sengau m/ng di akhir silaba' },
  { char: 'ḥ', upper: 'Ḥ', name: 'Visarga', phonetic: 'hembusan nafas h halus di akhir' },
  { char: 'ś', upper: 'Ś', name: 'S Palatal', phonetic: 's lembut mendesis (seperti sy / sh pada śānti)' },
  { char: 'ṣ', upper: 'Ṣ', name: 'S Retrofleks', phonetic: 'sh dengan lidah melengkung ke langit-langit' },
  { char: 'ṇ', upper: 'Ṇ', name: 'N Retrofleks', phonetic: 'n dengan ujung lidah ke langit-langit' },
  { char: 'ṭ', upper: 'Ṭ', name: 'T Retrofleks', phonetic: 't keras lidah ke atas' },
  { char: 'ḍ', upper: 'Ḍ', name: 'D Retrofleks', phonetic: 'd keras lidah ke atas' },
  { char: 'ñ', upper: 'Ñ', name: 'N Palatal', phonetic: 'ny (seperti jñāna = jnyana)' },
];
