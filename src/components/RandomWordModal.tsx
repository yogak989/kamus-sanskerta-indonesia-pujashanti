import React from 'react';
import { X, Sparkles, Volume2, Copy, Bookmark, Check, ArrowRight } from 'lucide-react';
import { DictionaryEntry } from '../types/dictionary';

interface RandomWordModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry: DictionaryEntry | null;
  onNextRandom: () => void;
  onCopy: (entry: DictionaryEntry) => void;
  onToggleBookmark: (id: string) => void;
  isBookmarked: boolean;
  onSelectWord: (term: string) => void;
  copiedId: string | null;
}

export const RandomWordModal: React.FC<RandomWordModalProps> = ({
  isOpen,
  onClose,
  entry,
  onNextRandom,
  onCopy,
  onToggleBookmark,
  isBookmarked,
  onSelectWord,
  copiedId
}) => {
  if (!isOpen || !entry) return null;

  const playPronunciation = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const primaryTerm = entry.terms[0] || entry.termsRaw;
      const utterance = new SpeechSynthesisUtterance(primaryTerm);
      utterance.lang = 'hi-IN';
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  const isCopied = copiedId === entry.id;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#0c241b] rounded-2xl shadow-2xl border border-emerald-100 dark:border-emerald-900/60 overflow-hidden flex flex-col">
        {/* Spiritual Lotus Graphic Pattern Header */}
        <div className="relative px-6 pt-6 pb-5 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-semibold tracking-wide border border-amber-300/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kosakata Pilihan Hari Ini</span>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-emerald-300 hover:text-white rounded-lg hover:bg-emerald-800/80 transition-colors"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-2">
            <h2 className="font-sanskrit text-3xl sm:text-4xl font-bold tracking-wide text-amber-100">
              {entry.termsRaw || entry.terms.join(' / ')}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-emerald-200">
              <span className="px-2 py-0.5 rounded bg-emerald-800/80 border border-emerald-700 font-mono">
                Bagian {entry.part}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-800/80 border border-emerald-700">
                Abjad {entry.letter}
              </span>
              {entry.rootGroup && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30 font-sanskrit">
                  Akar: {entry.rootGroup}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Word Definition Body */}
        <div className="p-6 space-y-4 text-stone-800 dark:text-stone-200">
          <div>
            <span className="text-xs uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400 block mb-1">
              Arti & Definisi Bahasa Indonesia:
            </span>
            <p className="text-base sm:text-lg leading-relaxed font-normal text-stone-800 dark:text-stone-100">
              {entry.definition}
            </p>
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-stone-200 dark:border-emerald-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={playPronunciation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors"
                title="Dengarkan pelafalan"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Pelafalan</span>
              </button>

              <button
                onClick={() => onCopy(entry)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-emerald-950/40 hover:bg-stone-200 dark:hover:bg-emerald-900 border border-stone-300 dark:border-emerald-800 rounded-lg transition-colors"
                title="Salin definisi"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400">Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </>
                )}
              </button>

              <button
                onClick={() => onToggleBookmark(entry.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  isBookmarked
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                    : 'bg-stone-100 dark:bg-emerald-950/40 text-stone-700 dark:text-stone-200 border-stone-300 dark:border-emerald-800 hover:bg-stone-200'
                }`}
                title={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan ke favorit'}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-amber-500' : ''}`} />
                <span>{isBookmarked ? 'Tersimpan' : 'Simpan'}</span>
              </button>
            </div>

            <button
              onClick={() => {
                onSelectWord(entry.terms[0] || entry.termsRaw);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              <span>Telusuri di Kamus</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Modal Footer with Shuffle Button */}
        <div className="px-6 py-4 bg-stone-50 dark:bg-[#071913] border-t border-stone-200 dark:border-emerald-950 flex items-center justify-between">
          <span className="text-xs text-stone-500 dark:text-stone-400">
            Kamus PujaShanti · 4.237 Kosakata
          </span>
          <button
            onClick={onNextRandom}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg shadow-xs transition-all active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Putar Acak Lagi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
