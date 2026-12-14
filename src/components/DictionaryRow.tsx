import React from 'react';
import { Copy, Check, Bookmark, Volume2, MessageSquarePlus, Sparkles } from 'lucide-react';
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
  onSuggestCorrection?: (entry: DictionaryEntry) => void;
  onAskAI?: (entry: DictionaryEntry) => void;
  /** Menutup keyboard virtual ponsel saat pengguna mengetuk baris hasil kosakata */
  onDismissKeyboard?: () => void;
}

export const DictionaryRow: React.FC<DictionaryRowProps> = ({
  entry,
  searchQuery,
  isBookmarked,
  onToggleBookmark,
  onCopy,
  isCopied,
  onSelectRootGroup,
  onSuggestCorrection,
  onAskAI,
  onDismissKeyboard,
}) => {
  const termLabel = entry.termsRaw || entry.terms.join(' / ');

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDismissKeyboard?.();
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
    <div
      onClick={() => onDismissKeyboard?.()}
      className="group w-full max-w-full min-w-0 box-border bg-white dark:bg-[#0c241b] rounded-lg border border-emerald-100 dark:border-emerald-900/60 p-3.5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
    >
      {/* Baris Istilah — Definisi Ringkas */}
      <div className="flex-1 min-w-0 space-y-1">
        <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed break-words">
          <strong className="font-sanskrit text-base sm:text-lg font-bold text-emerald-950 dark:text-emerald-100">
            <HighlightedText text={termLabel} query={searchQuery} />
          </strong>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold mx-1.5" aria-hidden="true">
            —
          </span>
          <HighlightedText text={entry.definition} query={searchQuery} />
        </p>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-400">
          <span className="font-mono">
            Bagian {entry.part} · {entry.letter}
          </span>
          {entry.rootGroup && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismissKeyboard?.();
                onSelectRootGroup?.(entry.rootGroup);
              }}
              className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Rumpun: {entry.rootGroup}
            </button>
          )}
        </div>
      </div>

      {/* Tombol Aksi dengan area sentuh minimal 40x40px & nol layout shift */}
      <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={playAudio}
          className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg cursor-pointer"
          title="Pelafalan"
          aria-label={`Pelafalan ${termLabel}`}
        >
          <Volume2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismissKeyboard?.();
            onCopy(entry);
          }}
          className={`w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
            isCopied
              ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950'
              : 'text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
          }`}
          title={isCopied ? 'Tersalin!' : 'Salin definisi'}
          aria-label={isCopied ? 'Tersalin' : `Salin ${termLabel}`}
        >
          {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismissKeyboard?.();
            onToggleBookmark(entry.id);
          }}
          className={`w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
            isBookmarked
              ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
              : 'text-stone-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-emerald-950/60'
          }`}
          title={isBookmarked ? 'Hapus tersimpan' : 'Simpan'}
          aria-label={isBookmarked ? `Hapus ${termLabel} dari tersimpan` : `Simpan ${termLabel}`}
        >
          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current text-amber-500' : ''}`} />
        </button>

        {onSuggestCorrection && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismissKeyboard?.();
              onSuggestCorrection(entry);
            }}
            className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-emerald-950/60 rounded-lg cursor-pointer transition-colors"
            title="Usulkan perbaikan entri ini"
            aria-label={`Usulkan perbaikan untuk ${termLabel}`}
          >
            <MessageSquarePlus className="w-4 h-4" />
          </button>
        )}

        {onAskAI && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismissKeyboard?.();
              onAskAI(entry);
            }}
            className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-emerald-700 dark:hover:text-amber-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg cursor-pointer transition-colors"
            title="Tanya Asisten AI tentang kosakata ini"
            aria-label={`Tanya AI tentang ${termLabel}`}
          >
            <Sparkles className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
