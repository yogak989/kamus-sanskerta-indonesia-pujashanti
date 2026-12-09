export interface DictionaryEntry {
  id: string;
  letter: string;
  rootGroup: string;
  terms: string[];
  termsRaw: string;
  searchKey: string;
  definition: string;
  part: number; // 1 (A-M) or 2 (N-Y)
}

export interface DictionaryApiResponse {
  updatedAt: string;
  totalEntries: number;
  counts: {
    part1: number;
    part2: number;
  };
  entries: DictionaryEntry[];
}

export type PartFilter = 'all' | 1 | 2;
export type ViewMode = 'cards' | 'compact';
