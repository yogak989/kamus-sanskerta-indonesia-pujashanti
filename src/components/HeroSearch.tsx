import React from 'react';
import { Search, X, Sparkles, BookOpen } from 'lucide-react';
import { IAST_KEYBOARD_CHARS } from '../utils/sanskritNormalizer';

interface HeroSearchProps {
  query: string;
  onQueryChange: (newQuery: string) => void;
  /** Dipanggil saat form di-submit (Enter / Search pada keyboard ponsel) untuk flush filter langsung */
  onSearchSubmit: () => void;
  /** Ref input diteruskan dari App agar tombol/hasil kamus dapat menutup keyboard virtual via blur() */
  inputRef: React.RefObject<HTMLInputElement | null>;
  onOpenRandomModal: () => void;
  onOpenIastGuide: () => void;
  totalEntries: number;
  filteredCount: number;
  isSearching: boolean;
}

export const HeroSearch: React.FC<HeroSearchProps> = ({
  query,
  onQueryChange,
  onSearchSubmit,
  inputRef,
  onOpenRandomModal,
  onOpenIastGuide,
  totalEntries,
  filteredCount,
  isSearching,
}) => {
  const handleInsertChar = (char: string) => {
    if (!inputRef.current) {
      onQueryChange(query + char);
      return;
    }

    const input = inputRef.current;
    const start = input.selectionStart ?? query.length;
    const end = input.selectionEnd ?? query.length;
    const nextVal = query.substring(0, start) + char + query.substring(end);
    onQueryChange(nextVal);

    setTimeout(() => {
      input.focus();
      const nextPos = start + char.length;
      input.setSelectionRange(nextPos, nextPos);
    }, 10);
  };

  const handleClear = () => {
    onQueryChange('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  /**
   * Tangani submit form (tombol Enter / tombol "Search" pada keyboard virtual ponsel):
   * 1. Cegah reload halaman (e.preventDefault()).
   * 2. Jalankan filter seketika tanpa menunggu jeda debounce.
   * 3. Lepas fokus input (blur) agar keyboard virtual ponsel langsung menutup otomatis.
   */
  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSearchSubmit();
    inputRef.current?.blur();
  };

  return (
    <section className="relative w-full max-w-full px-4 sm:px-6 lg:px-8 mx-auto box-border overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#056048] to-[#047857] dark:from-[#03231a] dark:via-[#063326] dark:to-[#084533] text-white pt-8 pb-10 sm:pt-14 sm:pb-16 border-b border-emerald-800/60 shadow-inner">
      {/* Aksen latar geometri halus */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#fef08a_1px,transparent_1px)] [background-size:24px_24px]"
      />

      <div className="relative w-full max-w-4xl mx-auto text-center space-y-5 sm:space-y-6 min-w-0">
        {/* Subjudul & statistik total kosakata */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 w-full max-w-full min-w-0 text-xs font-medium text-emerald-200">
          <span className="text-amber-300">Direktori Leksikal Digital</span>
          <span aria-hidden="true">·</span>
          <span>PujaShanti Semara Media</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {totalEntries > 0 ? `${totalEntries.toLocaleString('id-ID')} Entri IAST` : '4.237 Entri'}
          </span>
        </div>

        {/* Judul Hero */}
        <div className="space-y-2 w-full min-w-0">
          <h1 className="font-sanskrit text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white drop-shadow-xs max-w-3xl mx-auto leading-tight break-words text-center">
            Kamus Sanskerta–Indonesia
          </h1>
          <p className="text-emerald-100/90 text-sm sm:text-base max-w-2xl mx-auto font-normal leading-relaxed break-words">
            Eksplorasi ribuan kosakata Sanskerta kuno dengan transliterasi IAST berstandar universal dan pencarian cerdas toleran fonetik.
          </p>
        </div>

        {/* Form Pencarian Semantik dengan dukungan Enter / Tombol Cari Keyboard Ponsel */}
        <div className="w-full max-w-2xl mx-auto min-w-0">
          <form role="search" onSubmit={handleFormSubmit} className="w-full max-w-full min-w-0">
            <div className="relative flex items-center w-full max-w-full min-w-0 box-border shadow-xl rounded-2xl bg-white dark:bg-[#0a231a] border-2 border-emerald-400/40 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-400/20 transition-all">
              <button
                type="submit"
                aria-label="Cari kosakata"
                className="pl-3.5 sm:pl-5 text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-200 shrink-0 cursor-pointer"
                title="Tekan untuk mencari dan tutup keyboard"
              >
                <Search className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Cari kosakata Sanskerta atau arti Indonesia (misal: dharma, atman, karma, moksa)..."
                aria-label="Cari kosakata Sanskerta atau arti Indonesia"
                className="w-full max-w-full min-w-0 box-border py-3.5 sm:py-4.5 pl-2.5 sm:pl-3 pr-11 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-emerald-300/50 text-sm sm:text-base bg-transparent focus:outline-hidden"
              />

              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-2.5 w-9 h-9 flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 rounded-full hover:bg-stone-100 dark:hover:bg-emerald-900 transition-colors cursor-pointer"
                  title="Hapus kata kunci pencarian"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          {/* Status Hasil Pencarian */}
          {isSearching && (
            <div className="mt-2 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2 px-1 w-full min-w-0">
              <span className="min-w-0 break-words">
                Menemukan <strong className="text-amber-300 font-mono tabular-nums">{filteredCount.toLocaleString('id-ID')}</strong> kosakata untuk &ldquo;{query}&rdquo;
              </span>
              <button
                type="button"
                onClick={handleClear}
                className="text-amber-300 hover:text-amber-100 underline transition-colors cursor-pointer shrink-0"
              >
                Reset pencarian
              </button>
            </div>
          )}
        </div>

        {/* Keyboard Diakritik IAST */}
        <div className="w-full max-w-2xl mx-auto space-y-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs text-emerald-200/90 px-1">
            <span className="font-medium text-emerald-100 flex items-center gap-1.5 min-w-0">
              <span>Keyboard Diakritik IAST:</span>
              <span className="text-[10px] text-emerald-300/70 hidden sm:inline">(klik untuk menyisipkan)</span>
            </span>
            <button
              type="button"
              onClick={onOpenIastGuide}
              className="text-amber-300 hover:text-amber-200 hover:underline flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Panduan Bunyi</span>
            </button>
          </div>

          <div className="grid grid-cols-7 sm:flex sm:flex-wrap justify-center gap-1.5 w-full p-2 bg-emerald-950/40 dark:bg-[#031d15]/60 rounded-xl border border-emerald-700/50 backdrop-blur-xs box-border">
            {IAST_KEYBOARD_CHARS.map((k) => (
              <button
                type="button"
                key={k.char}
                onClick={() => handleInsertChar(k.char)}
                title={`${k.name}: ${k.phonetic}`}
                className="w-full aspect-square sm:w-10 sm:h-10 min-w-0 flex items-center justify-center font-sanskrit text-base font-bold text-amber-200 bg-emerald-900/80 hover:bg-emerald-800 active:bg-amber-500 active:text-emerald-950 rounded-lg border border-emerald-700/70 hover:border-amber-300/60 shadow-xs hover:scale-105 transition-all cursor-pointer"
              >
                {k.char}
              </button>
            ))}
          </div>
        </div>

        {/* Tombol Aksi Cepat */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1 w-full min-w-0">
          <button
            type="button"
            onClick={onOpenRandomModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-emerald-950 bg-amber-400 hover:bg-amber-300 active:scale-95 shadow-md shadow-amber-950/20 transition-all cursor-pointer max-w-full"
          >
            <Sparkles className="w-4 h-4 text-emerald-900 shrink-0" />
            <span>Kata Acak (Kosakata Hari Ini)</span>
          </button>

          <button
            type="button"
            onClick={onOpenIastGuide}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium text-emerald-100 bg-emerald-900/60 hover:bg-emerald-800/80 border border-emerald-700/80 transition-colors cursor-pointer max-w-full"
          >
            <BookOpen className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Pelajari Kaidah Fonetik IAST</span>
          </button>
        </div>
      </div>
    </section>
  );
};
