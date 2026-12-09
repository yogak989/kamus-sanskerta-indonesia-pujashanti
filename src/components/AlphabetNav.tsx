import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AlphabetNavProps {
  selectedLetter: string; // 'ALL' or 'A', 'B', etc.
  onSelectLetter: (letter: string) => void;
  letterCounts: Record<string, number>;
  totalCount: number;
}

const ALPHABET_LIST = [
  'A', 'B', 'C', 'D', 'E', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'Y'
];

export const AlphabetNav: React.FC<AlphabetNavProps> = ({
  selectedLetter,
  onSelectLetter,
  letterCounts,
  totalCount,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -200 : 200;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="sticky top-16 z-30 w-full max-w-full overflow-x-hidden bg-white/95 dark:bg-[#081e17]/95 backdrop-blur-md border-b border-emerald-100 dark:border-emerald-900/60 shadow-xs">
      <div className="w-full max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 flex items-center justify-between min-w-0">
        {/* Scroll Left Button */}
        <button
          onClick={() => scroll('left')}
          className="hidden sm:flex p-1.5 text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 rounded-lg transition-colors cursor-pointer shrink-0"
          aria-label="Gulir abjad ke kiri"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scrollable Letter Track */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-w-0 w-full max-w-full flex items-center gap-1 overflow-x-auto py-2.5 px-1 sm:px-2 no-scrollbar scroll-smooth"
        >
          {/* 'Semua' button */}
          <button
            onClick={() => onSelectLetter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              selectedLetter === 'ALL'
                ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700'
            }`}
          >
            <span>Semua Abjad</span>
            <span className="ml-1.5 opacity-75 text-[10px] font-mono tabular-nums">
              ({totalCount.toLocaleString('id-ID')})
            </span>
          </button>

          <span className="h-4 w-px bg-stone-200 dark:bg-emerald-900 mx-1 shrink-0" aria-hidden="true" />

          {/* Individual Alphabet Buttons */}
          {ALPHABET_LIST.map((letter) => {
            const count = letterCounts[letter] || 0;
            const isSelected = selectedLetter === letter;
            const isDisabled = count === 0;

            return (
              <button
                key={letter}
                disabled={isDisabled}
                onClick={() => onSelectLetter(letter)}
                title={isDisabled ? `Tidak ada kosakata berawalan ${letter}` : `${count} kosakata berawalan ${letter}`}
                className={`min-w-8 h-8 px-2 flex items-center justify-center gap-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-xs scale-105'
                    : isDisabled
                    ? 'text-stone-300 dark:text-stone-700 cursor-not-allowed opacity-40'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700 dark:hover:text-emerald-300'
                }`}
              >
                <span className="font-sanskrit text-sm">{letter}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] font-mono tabular-nums ${
                      isSelected ? 'text-emerald-100' : 'text-stone-400 dark:text-stone-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scroll Right Button */}
        <button
          onClick={() => scroll('right')}
          className="hidden sm:flex p-1.5 text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 rounded-lg transition-colors cursor-pointer"
          aria-label="Gulir abjad ke kanan"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
