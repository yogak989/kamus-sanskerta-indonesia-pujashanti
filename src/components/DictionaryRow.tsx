import React from 'react';
import { Copy, Check, Bookmark, Volume2 } from 'lucide-react';
import { DictionaryEntry } from '../types/dictionary';
import { HighlightedText } from '../utils/highlight';

interface DictionaryRowProps {
  entry: DictionaryEntry;
  searchQuery: string;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onCopy: (entry: DictionaryEntry) => void;
  isCopied: boolean;
  onSelectRootGroup?: (group: string) => void;
}

export const DictionaryRow: React.FC<DictionaryRowProps> = ({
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

  return (
    <div className="group w-full max-w-full min-w-0 box-border bg-white dark:bg-[#0c241b] rounded-lg border border-emerald-100 dark:border-emerald-900/60 p-3.5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Term + Def */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline gap-2 mb-1 min-w-0">
          <span className="font-sanskrit text-base sm:text-lg font-bold text-emerald-950 dark:text-emerald-100 break-words">
            <HighlightedText text={entry.termsRaw || entry.terms.join(' / ')} query={searchQuery} />
          </span>

          {entry.rootGroup && (
            <button
              onClick={() => onSelectRootGroup && onSelectRootGroup(entry.rootGroup)}
              className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              (Rumpun: {entry.rootGroup})
            </button>
          )}

          <span className="text-[10px] text-stone-400 font-mono">
            P.{entry.part} · {entry.letter}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 line-clamp-2">
          <HighlightedText text={entry.definition} query={searchQuery} />
        </p>
      </div>

      {/* Row Actions */}
      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
        <button
          onClick={playAudio}
          className="p-1.5 text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded cursor-pointer"
          title="Pelafalan"
          aria-label="Pelafalan"
        >
          <Volume2 className="w-4 h-4" />
        </button>

        <button
          onClick={() => onCopy(entry)}
          className={`p-1.5 rounded cursor-pointer transition-colors ${
            isCopied
              ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950'
              : 'text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300'
          }`}
          title="Salin definisi"
          aria-label="Salin definisi"
        >
          {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>

        <button
          onClick={() => onToggleBookmark(entry.id)}
          className={`p-1.5 rounded cursor-pointer transition-colors ${
            isBookmarked
              ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
              : 'text-stone-400 hover:text-amber-500'
          }`}
          title={isBookmarked ? 'Hapus tersimpan' : 'Simpan'}
          aria-label="Simpan kata"
        >
          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current text-amber-500' : ''}`} />
        </button>
      </div>
    </div>
  );
};
