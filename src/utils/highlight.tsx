import React from 'react';
import { stripDiacriticsPreserveLayout } from './sanskritNormalizer';

/**
 * Membangun teks tanpa diakritik beserta peta indeks ke string asli `text`
 * sehingga sorotan (<mark>) selalu tepat sasaran meski teks asli memakai NFC/NFD.
 */
function buildHighlightMap(text: string): { clean: string; indexMap: number[] } {
  let clean = '';
  const indexMap: number[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // Lewati combining diacritical marks jika input sudah NFD
    if (/[\u0300-\u036f]/.test(ch)) {
      continue;
    }
    const stripped = stripDiacriticsPreserveLayout(ch);
    for (let j = 0; j < stripped.length; j++) {
      clean += stripped[j];
      indexMap.push(i);
    }
  }

  return { clean, indexMap };
}

/**
 * Merender teks dengan sorotan warna emas pada kata kunci yang cocok (toleran diakritik IAST).
 */
export function HighlightedText({
  text,
  query,
  className = '',
}: {
  text: string;
  query: string;
  className?: string;
}): React.JSX.Element {
  if (!query || !query.trim() || !text) {
    return <span className={className}>{text}</span>;
  }

  const normalizedQuery = stripDiacriticsPreserveLayout(query.trim());
  if (!normalizedQuery) {
    return <span className={className}>{text}</span>;
  }

  const { clean, indexMap } = buildHighlightMap(text);
  const matchIndex = clean.indexOf(normalizedQuery);
  if (matchIndex === -1) {
    return <span className={className}>{text}</span>;
  }

  const origStart = indexMap[matchIndex];
  const lastCleanIdx = matchIndex + normalizedQuery.length - 1;
  let origEnd = (indexMap[lastCleanIdx] ?? origStart) + 1;

  // Sertakan combining marks yang mungkin menempel pada karakter terakhir
  while (origEnd < text.length && /[\u0300-\u036f]/.test(text[origEnd])) {
    origEnd++;
  }

  const before = text.slice(0, origStart);
  const match = text.slice(origStart, origEnd);
  const after = text.slice(origEnd);

  return (
    <span className={className}>
      {before}
      <mark className="bg-amber-200 dark:bg-amber-900/70 text-amber-950 dark:text-amber-100 px-0.5 rounded-xs font-semibold">
        {match}
      </mark>
      <HighlightedText text={after} query={query} />
    </span>
  );
}
