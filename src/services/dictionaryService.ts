import { DictionaryApiResponse, DictionaryEntry } from '../types/dictionary';
import { preindexEntries } from '../utils/sanskritNormalizer';

const API_ENDPOINT = 'https://kamus-semara-worker.mediasemara.workers.dev/api/kamus';
const CACHE_KEY = 'pujashanti_kamus_cache_v1';
const CACHE_TIME_KEY = 'pujashanti_kamus_cache_timestamp';
const BOOKMARKS_KEY = 'pujashanti_kamus_bookmarks_v1';

// Fallback emergency seed in case network is down on very first visit
const EMERGENCY_SEED_ENTRIES: DictionaryEntry[] = [
  {
    id: 'seed-1',
    letter: 'D',
    rootGroup: 'Dhṛ',
    terms: ['Dharma'],
    termsRaw: 'Dharma',
    searchKey: 'dharma kewajiban moral hukum alam kebenaran universal kebajikan hakiki',
    definition: 'Kewajiban moral, hukum alam semesta, kebajikan hakiki, tatanan kosmis yang menopang kehidupan.',
    part: 1
  },
  {
    id: 'seed-2',
    letter: 'K',
    rootGroup: 'Kṛ',
    terms: ['Karma', 'Karman'],
    termsRaw: 'Karma / Karman',
    searchKey: 'karma karman perbuatan aksi hukum sebab akibat buah perbuatan',
    definition: 'Perbuatan, aksi, kerja; hukum sebab akibat spiritual di mana setiap tindakan menghasilkan buah (phala).',
    part: 1
  },
  {
    id: 'seed-3',
    letter: 'A',
    rootGroup: 'At',
    terms: ['Ātman', 'Ātmā'],
    termsRaw: 'Ātman / Ātmā',
    searchKey: 'atman atma percikan suci sang pencipta jiwa sejati roh hakiki kesadaran murni',
    definition: 'Percikan suci ketuhanan dalam setiap makhluk hidup; jiwa sejati, roh abadi yang tidak terikat kelahiran dan kematian.',
    part: 1
  },
  {
    id: 'seed-4',
    letter: 'M',
    rootGroup: 'Muc',
    terms: ['Mokṣa', 'Mukti'],
    termsRaw: 'Mokṣa / Mukti',
    searchKey: 'moksa mukti moksha pembebasan spiritual pelepasan dari siklus kelahiran samsara',
    definition: 'Pembebasan spiritual tertinggi; pelepasan abadi dari siklus samsara (kelahiran kembali) dan penyatuan dengan Brahman.',
    part: 1
  },
  {
    id: 'seed-5',
    letter: 'S',
    rootGroup: 'Śam',
    terms: ['Śānti', 'Shanti'],
    termsRaw: 'Śānti',
    searchKey: 'santi shanti kedamaian ketenangan batin keheningan spiritual',
    definition: 'Kedamaian luhur, ketenangan batin, keheningan spiritual yang melampaui segala gejolak duniawi.',
    part: 2
  },
  {
    id: 'seed-6',
    letter: 'B',
    rootGroup: 'Bṛh',
    terms: ['Brahman'],
    termsRaw: 'Brahman',
    searchKey: 'brahman realitas tertinggi tuhan yang maha esa sumber segala ciptaan',
    definition: 'Realitas Tertinggi yang Mutlak; Tuhan Yang Maha Esa tanpa awal dan akhir, asal dan muara dari seluruh semesta.',
    part: 1
  },
  {
    id: 'seed-7',
    letter: 'Y',
    rootGroup: 'Yuj',
    terms: ['Yoga'],
    termsRaw: 'Yoga',
    searchKey: 'yoga penyatuan disiplin meditasi pengendalian pikiran raga',
    definition: 'Penyatuan; disiplin spiritual yang menghubungkan kesadaran individu (Ātman) dengan Kesadaran Kosmis (Brahman).',
    part: 2
  },
  {
    id: 'seed-8',
    letter: 'A',
    rootGroup: 'Hiṃs',
    terms: ['Ahiṃsā'],
    termsRaw: 'Ahiṃsā',
    searchKey: 'ahimsa tanpa kekerasan belas kasih cinta kasih tidak menyakiti',
    definition: 'Tanpa kekerasan; prinsip luhur cinta kasih universal dengan tidak menyakiti makhluk hidup apa pun melalui pikiran, perkataan, maupun perbuatan.',
    part: 1
  }
];

export interface FetchResult {
  data: DictionaryApiResponse;
  source: 'network' | 'cache' | 'emergency_seed';
  cachedAt?: string;
}

/**
 * Loads the dictionary data from local cache or remote Cloudflare Worker KV API.
 */
export async function loadDictionary(forceRefresh = false): Promise<FetchResult> {
  // 1. If not forcing refresh, check localStorage first for instant load
  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as DictionaryApiResponse;
        if (parsed && Array.isArray(parsed.entries) && parsed.entries.length > 0) {
          // Trigger a background silent update if older than 24h
          const cacheAgeMs = cachedTime ? Date.now() - new Date(cachedTime).getTime() : Infinity;
          if (cacheAgeMs > 24 * 60 * 60 * 1000) {
            // Background refresh without blocking
            fetchAndCacheDictionary().catch(err => console.warn('Background sync failed:', err));
          }
          // Pra-indeksasi sekali saja di memori browser setelah dibaca dari cache
          return {
            data: {
              ...parsed,
              entries: preindexEntries(parsed.entries),
            },
            source: 'cache',
            cachedAt: cachedTime || undefined
          };
        }
      }
    } catch (e) {
      console.warn('Failed to read from localStorage cache:', e);
    }
  }

  // 2. Fetch from Cloudflare Worker KV API
  try {
    return await fetchAndCacheDictionary();
  } catch (networkError) {
    console.error('Network fetch failed:', networkError);

    // If network fails, try reading cached even if forceRefresh was requested
    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = localStorage.getItem(CACHE_KEY);
        const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as DictionaryApiResponse;
          if (parsed && parsed.entries && parsed.entries.length > 0) {
            return {
              data: {
                ...parsed,
                entries: preindexEntries(parsed.entries),
              },
              source: 'cache',
              cachedAt: cachedTime || undefined
            };
          }
        }
      } catch (e) {
        console.warn('Fallback cache read failed:', e);
      }
    }

    // Emergency offline seed so the user never sees a broken page
    return {
      data: {
        updatedAt: new Date().toISOString(),
        totalEntries: EMERGENCY_SEED_ENTRIES.length,
        counts: {
          part1: EMERGENCY_SEED_ENTRIES.filter(e => e.part === 1).length,
          part2: EMERGENCY_SEED_ENTRIES.filter(e => e.part === 2).length,
        },
        entries: preindexEntries(EMERGENCY_SEED_ENTRIES)
      },
      source: 'emergency_seed'
    };
  }
}

/**
 * Fetches fresh data from API and saves to cache.
 */
export async function fetchAndCacheDictionary(): Promise<FetchResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

  try {
    const response = await fetch(API_ENDPOINT, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json'
      }
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
    }

    const data: DictionaryApiResponse = await response.json();

    if (!data || !Array.isArray(data.entries)) {
      throw new Error('Format data API tidak valid');
    }

    // Save to localStorage
    if (typeof window !== 'undefined') {
      try {
        const now = new Date().toISOString();
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        localStorage.setItem(CACHE_TIME_KEY, now);
      } catch (storageErr) {
        console.warn('localStorage quota exceeded, skipping local cache:', storageErr);
      }
    }

    // Pra-indeksasi sekali saja di memori browser sebelum dikembalikan ke UI
    return {
      data: {
        ...data,
        entries: preindexEntries(data.entries),
      },
      source: 'network',
      cachedAt: new Date().toISOString()
    };
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// ==========================================
// Bookmarks / Saved Words Management
// ==========================================

export function getSavedBookmarkIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveBookmarkIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(Array.from(ids)));
  } catch (e) {
    console.warn('Failed to save bookmarks:', e);
  }
}
