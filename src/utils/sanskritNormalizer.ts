import { DictionaryEntry } from '../types/dictionary';

// Mapping for IAST diacritics to standard Latin letters
const DIACTRIC_MAP: Record<string, string> = {
  'ā': 'a', 'Ā': 'A',
  'ī': 'i', 'Ī': 'I',
  'ū': 'u', 'Ū': 'U',
  'ṛ': 'r', 'Ṛ': 'R',
  'ṝ': 'r', 'Ṝ': 'R',
  'ḷ': 'l', 'Ḷ': 'L',
  'ḹ': 'l', 'Ḹ': 'L',
  'ṃ': 'm', 'Ṃ': 'M',
  'ṁ': 'm', 'Ṁ': 'M',
  'ḥ': 'h', 'Ḥ': 'H',
  'ś': 's', 'Ś': 'S',
  'ṣ': 's', 'Ṣ': 'S',
  'ṇ': 'n', 'Ṇ': 'N',
  'ñ': 'n', 'Ñ': 'N',
  'ṅ': 'n', 'Ṅ': 'N',
  'ṭ': 't', 'Ṭ': 'T',
  'ḍ': 'd', 'Ḍ': 'D',
};

/**
 * Normalizes text by removing IAST diacritics and converting to lowercase.
 */
export function normalizeIAST(text: string): string {
  if (!text) return '';
  let normalized = text;
  for (const [diacritic, plain] of Object.entries(DIACTRIC_MAP)) {
    normalized = normalized.split(diacritic).join(plain);
  }
  return normalized.toLowerCase().trim();
}

/**
 * Creates search variations to tolerate common Indonesian and phonetic spellings:
 * - "sh" -> "s" (shanti -> santi, krishna -> krsna, moksha -> moksa)
 * - "ch" -> "c" (chakra -> cakra)
 * - "w" -> "v" (dewa -> deva, swami -> svami)
 */
export function getSearchTokens(input: string): string[] {
  const norm = normalizeIAST(input);
  if (!norm) return [];

  const tokens = new Set<string>();
  tokens.add(norm);

  // Variant replacing 'sh' with 's'
  if (norm.includes('sh')) {
    tokens.add(norm.replace(/sh/g, 's'));
  }
  // Variant replacing 'ch' with 'c'
  if (norm.includes('ch')) {
    tokens.add(norm.replace(/ch/g, 'c'));
  }
  // Variant replacing 'w' with 'v'
  if (norm.includes('w')) {
    tokens.add(norm.replace(/w/g, 'v'));
  }
  // Variant replacing 'v' with 'w'
  if (norm.includes('v')) {
    tokens.add(norm.replace(/v/g, 'w'));
  }

  return Array.from(tokens);
}

export interface MatchScore {
  score: number;
  matchedField: 'exact_term' | 'starts_term' | 'includes_term' | 'definition' | 'search_key' | 'none';
}

/**
 * Computes a relevance score based on:
 * 1) Exact match on Sanskrit terms (Score: 1000)
 * 2) Starts with query on Sanskrit terms (Score: 500)
 * 3) Includes query in Sanskrit terms (Score: 250)
 * 4) Includes query in Indonesian definition (Score: 100)
 * 5) Matches searchKey (Score: 50)
 */
export function calculateRelevance(entry: DictionaryEntry, query: string): MatchScore {
  const cleanQuery = query.trim();
  if (!cleanQuery) return { score: 0, matchedField: 'none' };

  const queryVariants = getSearchTokens(cleanQuery);
  let bestScore = 0;
  let bestField: MatchScore['matchedField'] = 'none';

  const termNorms = entry.terms.map(t => normalizeIAST(t));
  const rawTermNorm = normalizeIAST(entry.termsRaw);
  const defNorm = normalizeIAST(entry.definition);
  const searchKeyNorm = entry.searchKey ? normalizeIAST(entry.searchKey) : '';

  for (const q of queryVariants) {
    // 1. Exact match
    for (const term of termNorms) {
      if (term === q) {
        return { score: 1000, matchedField: 'exact_term' };
      }
    }
    if (rawTermNorm === q) {
      return { score: 1000, matchedField: 'exact_term' };
    }

    // 2. Starts with query in term
    for (const term of termNorms) {
      if (term.startsWith(q)) {
        const score = 500 + Math.max(0, 50 - (term.length - q.length));
        if (score > bestScore) {
          bestScore = score;
          bestField = 'starts_term';
        }
      }
    }

    // 3. Includes query in term
    for (const term of termNorms) {
      if (term.includes(q)) {
        const score = 250 + Math.max(0, 30 - (term.length - q.length));
        if (score > bestScore) {
          bestScore = score;
          bestField = 'includes_term';
        }
      }
    }

    // 4. Includes in definition
    if (defNorm.includes(q)) {
      // Bonus if definition starts with the word or word boundary match
      const boundaryRegex = new RegExp(`\\b${escapeRegExp(q)}\\b`, 'i');
      const hasExactWord = boundaryRegex.test(defNorm);
      const score = 100 + (hasExactWord ? 40 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestField = 'definition';
      }
    }

    // 5. In searchKey
    if (searchKeyNorm && searchKeyNorm.includes(q)) {
      if (50 > bestScore) {
        bestScore = 50;
        bestField = 'search_key';
      }
    }
  }

  return { score: bestScore, matchedField: bestField };
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
