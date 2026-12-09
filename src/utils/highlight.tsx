import React from 'react';
import { normalizeIAST } from './sanskritNormalizer';

/**
 * Renders text with matched query characters highlighted in warm gold.
 * Supports diacritic-insensitive matching.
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

  const cleanQuery = query.trim();
  const normalizedQuery = normalizeIAST(cleanQuery);
  const normalizedText = normalizeIAST(text);

  if (!normalizedQuery || !normalizedText.includes(normalizedQuery)) {
    return <span className={className}>{text}</span>;
  }

  // Find occurrences of normalizedQuery in normalizedText
  const matchIndex = normalizedText.indexOf(normalizedQuery);
  if (matchIndex === -1) {
    return <span className={className}>{text}</span>;
  }

  // Since normalized text might have 1:1 char length mapping with the original text
  // (ā -> a, ī -> i are 1-to-1 character lengths in Unicode!),
  // text[matchIndex ... matchIndex + normalizedQuery.length] corresponds to the exact slice!
  const queryLen = normalizedQuery.length;
  const before = text.slice(0, matchIndex);
  const match = text.slice(matchIndex, matchIndex + queryLen);
  const after = text.slice(matchIndex + queryLen);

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
