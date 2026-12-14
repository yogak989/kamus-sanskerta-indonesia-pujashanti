import React from 'react';
import { Copy, Check, Bookmark, Volume2, Share2, MessageSquarePlus, Sparkles } from 'lucide-react';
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
  onSuggestCorrection?: (entry: DictionaryEntry) => void;
  onAskAI?: (entry: DictionaryEntry) => void;
  /** Menutup keyboard virtual ponsel saat pengguna mengetuk kartu hasil kosakata */
  onDismissKeyboard?: () => void;
}

export const DictionaryCard: React.FC<DictionaryCardProps> = ({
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

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDismissKeyboard?.();
    const textToShare = `${termLabel}: ${entry.definition}\n— Kamus Sanskerta PujaShanti`;
    if (navigator.share) {
      navigator.share({
        title: `${termLabel} — Kamus Sanskerta PujaShanti`,
        text: textToShare,
        url: window.location.href,
      }).catch(() => {});
    } else {
      onCopy(entry);
    }
  };

  return (
    <article
      onClick={() => onDismissKeyboard?.()}
      className="group relative w-full max-w-full min-w-0 box-border bg-white dark:bg-[#0c241b] rounded-xl border border-emerald-100 dark:border-emerald-900/60 border-l-4 border-l-emerald-600 dark:border-l-emerald-500 shadow-xs hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-700/80 transition-all duration-200 p-4 sm:p-5 flex flex-col justify-between gap-3"
    >
      {/* Baris Atas: Metadata ringkas + Tombol aksi ramah sentuh (>= 40px, nol layout shift) */}
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] min-w-0 pt-1">
          <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-emerald-950 font-mono">
            Bagian {entry.part} ({entry.part === 1 ? 'A–M' : 'N–Y'})
          </span>

          <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-emerald-950 font-sanskrit">
            Abjad {entry.letter}
          </span>

          {entry.rootGroup && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismissKeyboard?.();
                onSelectRootGroup?.(entry.rootGroup);
              }}
              className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors font-medium inline-flex items-center gap-1 cursor-pointer"
              title={`Klik untuk melihat semua kosakata dalam rumpun "${entry.rootGroup}"`}
            >
              <span>Rumpun:</span>
              <strong className="font-sanskrit">{entry.rootGroup}</strong>
            </button>
          )}
        </div>

        {/* Tombol Aksi dengan area sentuh minimal 40x40px & tanpa perubahan tinggi saat diklik */}
        <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
          <button
            type="button"
            onClick={playAudio}
            className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
            title="Dengarkan pelafalan IAST"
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
            className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isCopied
                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80'
                : 'text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
            }`}
            title={isCopied ? 'Tersalin!' : 'Salin kosakata dan definisi'}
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
            className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isBookmarked
                ? 'text-amber-500 hover:text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50'
                : 'text-stone-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-emerald-950/60'
            }`}
            title={isBookmarked ? 'Hapus dari daftar tersimpan' : 'Simpan ke daftar tersimpan'}
            aria-label={isBookmarked ? `Hapus ${termLabel} dari tersimpan` : `Simpan ${termLabel}`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
            title="Bagikan kosakata"
            aria-label={`Bagikan ${termLabel}`}
          >
            <Share2 className="w-4 h-4" />
          </button>

          {onSuggestCorrection && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismissKeyboard?.();
                onSuggestCorrection(entry);
              }}
              className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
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
              className="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-emerald-700 dark:hover:text-amber-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
              title="Tanya Asisten AI tentang kosakata ini"
              aria-label={`Tanya AI tentang ${termLabel}`}
            >
              <Sparkles className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Konten Utama Ringkas: <strong>Istilah</strong> — definisi. */}
      <p className="text-stone-700 dark:text-stone-200 text-sm sm:text-base leading-relaxed break-words min-w-0">
        <strong className="font-sanskrit text-lg sm:text-xl font-bold tracking-wide text-emerald-950 dark:text-emerald-100">
          <HighlightedText text={termLabel} query={searchQuery} />
        </strong>
        <span className="text-emerald-600 dark:text-emerald-400 font-semibold mx-1.5" aria-hidden="true">
          —
        </span>
        <HighlightedText text={entry.definition} query={searchQuery} />
      </p>
    </article>
  );
};
