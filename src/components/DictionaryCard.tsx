import React from 'react';
import { Copy, Check, Bookmark, Volume2, Share2 } from 'lucide-react';
import { DictionaryEntry } from '../types/dictionary';
import { HighlightedText } from '../utils/highlight';

interface DictionaryCardProps {
  entry: DictionaryEntry;
  searchQuery: string;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onCopy: (entry: DictionaryEntry) => void;
  isCopied: boolean;
  onSelectRootGroup?: (group: string) => void;
}

export const DictionaryCard: React.FC<DictionaryCardProps> = ({
  entry,
  searchQuery,
  isBookmarked,
  onToggleBookmark,
  onCopy,
  isCopied,
  onSelectRootGroup,
}) => {
  const playAudio = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const primaryTerm = entry.terms[0] || entry.termsRaw;
      const utterance = new SpeechSynthesisUtterance(primaryTerm);
      utterance.lang = 'hi-IN';
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleShare = () => {
    const textToShare = `${entry.termsRaw || entry.terms.join(' / ')}: ${entry.definition}\n— Kamus Sanskerta PujaShanti`;
    if (navigator.share) {
      navigator.share({
        title: `${entry.termsRaw} — Kamus Sanskerta PujaShanti`,
        text: textToShare,
        url: window.location.href,
      }).catch(() => {});
    } else {
      onCopy(entry);
    }
  };

  return (
    <article className="group relative w-full max-w-full min-w-0 box-border bg-white dark:bg-[#0c241b] rounded-xl border border-emerald-100 dark:border-emerald-900/60 border-l-4 border-l-emerald-600 dark:border-l-emerald-500 shadow-xs hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-700/80 transition-all duration-200 p-4 sm:p-5 flex flex-col justify-between">
      {/* Top Row: Terms & Action Buttons */}
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2 min-w-0">
          {/* Sanskrit IAST Term Heading */}
          <div className="flex-1 min-w-0">
            <h2 className="font-sanskrit text-xl sm:text-2xl font-bold tracking-wide text-emerald-950 dark:text-emerald-100 leading-tight break-words">
              <HighlightedText text={entry.termsRaw || entry.terms.join(' / ')} query={searchQuery} />
            </h2>
          </div>

          {/* Card Action Icons */}
          <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
            {/* Pronunciation Audio */}
            <button
              onClick={playAudio}
              className="p-1.5 text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
              title="Dengarkan pelafalan IAST"
              aria-label={`Pelafalan ${entry.termsRaw}`}
            >
              <Volume2 className="w-4 h-4" />
            </button>

            {/* Copy Button */}
            <button
              onClick={() => onCopy(entry)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isCopied
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60'
                  : 'text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
              }`}
              title="Salin kosakata dan definisi"
              aria-label="Salin definisi"
            >
              {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>

            {/* Bookmark Button */}
            <button
              onClick={() => onToggleBookmark(entry.id)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isBookmarked
                  ? 'text-amber-500 hover:text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50'
                  : 'text-stone-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-emerald-950/60'
              }`}
              title={isBookmarked ? 'Hapus dari daftar tersimpan' : 'Simpan ke daftar tersimpan'}
              aria-label="Simpan kata"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>

            {/* Share Button */}
            <button
              onClick={handleShare}
              className="p-1.5 text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
              title="Bagikan kosakata"
              aria-label="Bagikan kosakata"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Metadata Badges */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3.5 text-[11px]">
          {/* Part indicator */}
          <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-emerald-950 font-mono">
            Bagian {entry.part} ({entry.part === 1 ? 'A–M' : 'N–Y'})
          </span>

          {/* Letter indicator */}
          <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-emerald-950 font-sanskrit">
            Abjad {entry.letter}
          </span>

          {/* Clickable Root Group badge */}
          {entry.rootGroup && (
            <button
              type="button"
              onClick={() => onSelectRootGroup && onSelectRootGroup(entry.rootGroup)}
              className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors font-medium flex items-center gap-1 cursor-pointer"
              title={`Klik untuk melihat semua kosakata dalam rumpun "${entry.rootGroup}"`}
            >
              <span>Rumpun:</span>
              <strong className="font-sanskrit">{entry.rootGroup}</strong>
            </button>
          )}
        </div>

        {/* Definition Text */}
        <div className="text-stone-700 dark:text-stone-200 text-sm sm:text-base leading-relaxed break-words">
          <HighlightedText text={entry.definition} query={searchQuery} />
        </div>
      </div>

      {/* Copy notification badge feedback */}
      {isCopied && (
        <div className="mt-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1 font-medium">
          <Check className="w-3.5 h-3.5" />
          <span>Tersalin ke clipboard</span>
        </div>
      )}
    </article>
  );
};
