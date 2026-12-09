import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  BookOpen,
  Sparkles,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Layers,
  ArrowUp,
  Inbox
} from 'lucide-react';
import { DictionaryEntry, PartFilter, ViewMode } from './types/dictionary';
import { loadDictionary, fetchAndCacheDictionary, getSavedBookmarkIds, saveBookmarkIds } from './services/dictionaryService';
import { calculateRelevance } from './utils/sanskritNormalizer';
import { Header } from './components/Header';
import { HeroSearch } from './components/HeroSearch';
import { AlphabetNav } from './components/AlphabetNav';
import { FilterToolbar } from './components/FilterToolbar';
import { DictionaryCard } from './components/DictionaryCard';
import { DictionaryRow } from './components/DictionaryRow';
import { RandomWordModal } from './components/RandomWordModal';
import { IastGuideModal } from './components/IastGuideModal';
import { Footer } from './components/Footer';
import { Toast, ToastMessage } from './components/Toast';

const PAGE_SIZE = 40;

export default function App() {
  // Theme State (Default Emerald Light Mode)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pujashanti_theme') === 'dark';
    }
    return false;
  });

  // Data States
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [totalEntries, setTotalEntries] = useState<number>(0);
  const [partCounts, setPartCounts] = useState<{ part1: number; part2: number }>({ part1: 0, part2: 0 });
  const [dataSource, setDataSource] = useState<'network' | 'cache' | 'emergency_seed'>('network');
  const [lastUpdated, setLastUpdated] = useState<string | undefined>(undefined);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [partFilter, setPartFilter] = useState<PartFilter>('all');
  const [selectedRootGroup, setSelectedRootGroup] = useState<string>('');
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => getSavedBookmarkIds());
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modals & Notifications
  const [isIastGuideOpen, setIsIastGuideOpen] = useState<boolean>(false);
  const [isRandomWordOpen, setIsRandomWordOpen] = useState<boolean>(false);
  const [randomEntry, setRandomEntry] = useState<DictionaryEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);

  // Synchronize Dark Mode Class on Root
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pujashanti_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pujashanti_theme', 'light');
    }
  }, [isDarkMode]);

  // Track window scroll for back-to-top button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Dynamic SEO Title & Meta Description updates
  useEffect(() => {
    const DEFAULT_TITLE = 'Kamus Sanskerta–Indonesia (IAST) — PujaShanti Semara Media';
    const DEFAULT_DESC =
      'Kamus Sanskerta–Indonesia digital oleh PujaShanti Semara Media. Jelajahi ribuan kosakata Sanskerta kuno dengan transliterasi IAST, keyboard diakritik, dan pencarian cerdas toleran fonetik.';

    let nextTitle = DEFAULT_TITLE;
    let nextDesc = DEFAULT_DESC;

    if (isRandomWordOpen && randomEntry) {
      const wordLabel = randomEntry.termsRaw || randomEntry.terms.join(' / ');
      nextTitle = `${wordLabel} — Kamus Sanskerta–Indonesia | PujaShanti`;
      const cleanDef = randomEntry.definition.replace(/\s+/g, ' ').trim();
      nextDesc = `Arti kata Sanskerta ${wordLabel}: ${cleanDef.length > 130 ? `${cleanDef.slice(0, 127)}...` : cleanDef}`;
    } else if (selectedLetter !== 'ALL') {
      nextTitle = `Kosakata Sanskerta Huruf ${selectedLetter} — Kamus Sanskerta–Indonesia | PujaShanti`;
      nextDesc = `Jelajahi daftar kosakata Sanskerta–Indonesia berawalan huruf ${selectedLetter} dengan transliterasi IAST universal dan pencarian toleran fonetik di Kamus PujaShanti Semara Media.`;
    }

    document.title = nextTitle;

    const updateMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) {
        el.setAttribute('content', content);
      }
    };

    updateMeta('meta[name="description"]', nextDesc);
    updateMeta('meta[property="og:title"]', nextTitle);
    updateMeta('meta[property="og:description"]', nextDesc);
  }, [selectedLetter, isRandomWordOpen, randomEntry]);

  // Toast Dispatcher
  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Initial Data Load
  useEffect(() => {
    let isMounted = true;
    async function initData() {
      try {
        setLoading(true);
        const result = await loadDictionary(false);
        if (isMounted) {
          setEntries(result.data.entries || []);
          setTotalEntries(result.data.totalEntries || result.data.entries.length);
          setPartCounts(result.data.counts || {
            part1: result.data.entries.filter((e) => e.part === 1).length,
            part2: result.data.entries.filter((e) => e.part === 2).length,
          });
          setDataSource(result.source);
          setLastUpdated(result.cachedAt || result.data.updatedAt);
        }
      } catch (err) {
        console.error('Initialization error:', err);
        showToast('Gagal memuat data dari server, menggunakan cache luring.', 'warning');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    initData();
    return () => {
      isMounted = false;
    };
  }, [showToast]);

  // Refresh data handler
  const handleRefreshData = async () => {
    if (isRefreshing) return;
    try {
      setIsRefreshing(true);
      const result = await fetchAndCacheDictionary();
      setEntries(result.data.entries || []);
      setTotalEntries(result.data.totalEntries || result.data.entries.length);
      setPartCounts(result.data.counts || {
        part1: result.data.entries.filter((e) => e.part === 1).length,
        part2: result.data.entries.filter((e) => e.part === 2).length,
      });
      setDataSource('network');
      setLastUpdated(result.cachedAt || result.data.updatedAt);
      showToast('Data kamus berhasil diperbarui dari server Cloudflare Worker!', 'success');
    } catch (err) {
      console.error('Refresh error:', err);
      showToast('Gagal menyinkronkan data terbaru. Periksa koneksi internet Anda.', 'warning');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Bookmark Toggle
  const handleToggleBookmark = (id: string) => {
    const updated = new Set(savedIds);
    if (updated.has(id)) {
      updated.delete(id);
      showToast('Kosakata dihapus dari daftar tersimpan.', 'info');
    } else {
      updated.add(id);
      showToast('Kosakata berhasil disimpan ke daftar favorit!', 'success');
    }
    setSavedIds(updated);
    saveBookmarkIds(updated);
  };

  // Copy Word Definition
  const handleCopyWord = (entry: DictionaryEntry) => {
    const term = entry.termsRaw || entry.terms.join(' / ');
    const formatted = `${term} — ${entry.definition} (Kamus Sanskerta PujaShanti)`;
    navigator.clipboard
      .writeText(formatted)
      .then(() => {
        setCopiedId(entry.id);
        showToast(`Tersalin: "${term}"`, 'success');
        setTimeout(() => setCopiedId(null), 2500);
      })
      .catch(() => {
        showToast('Gagal menyalin ke clipboard', 'warning');
      });
  };

  // Pick Random Word
  const handleOpenRandomWord = () => {
    if (entries.length === 0) return;
    const pool = filteredEntries.length > 0 ? filteredEntries : entries;
    const randomIndex = Math.floor(Math.random() * pool.length);
    setRandomEntry(pool[randomIndex]);
    setIsRandomWordOpen(true);
  };

  const handleNextRandomWord = () => {
    if (entries.length === 0) return;
    const pool = filteredEntries.length > 0 ? filteredEntries : entries;
    let nextIndex = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && pool[nextIndex].id === randomEntry?.id) {
      nextIndex = (nextIndex + 1) % pool.length;
    }
    setRandomEntry(pool[nextIndex]);
  };

  // Derive all unique Root Groups
  const rootGroupList = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) {
      if (e.rootGroup && e.rootGroup.trim()) {
        set.add(e.rootGroup.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [entries]);

  // Compute letter counts for alphabet bar
  const letterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of entries) {
      const l = e.letter?.toUpperCase();
      if (l) {
        counts[l] = (counts[l] || 0) + 1;
      }
    }
    return counts;
  }, [entries]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedLetter, partFilter, selectedRootGroup, savedOnly]);

  // Filtered and Ranked Entries
  const filteredEntries = useMemo(() => {
    if (!entries || entries.length === 0) return [];

    let result = entries;

    // 1. Saved only filter
    if (savedOnly) {
      result = result.filter((e) => savedIds.has(e.id));
    }

    // 2. Part filter
    if (partFilter !== 'all') {
      result = result.filter((e) => e.part === partFilter);
    }

    // 3. Alphabet letter filter
    if (selectedLetter !== 'ALL') {
      result = result.filter((e) => e.letter?.toUpperCase() === selectedLetter);
    }

    // 4. Root group filter
    if (selectedRootGroup) {
      result = result.filter((e) => e.rootGroup === selectedRootGroup);
    }

    // 5. Smart Search & Ranking
    const cleanQ = searchQuery.trim();
    if (cleanQ) {
      const scored: Array<{ entry: DictionaryEntry; score: number }> = [];

      for (const entry of result) {
        const relevance = calculateRelevance(entry, cleanQ);
        if (relevance.score > 0) {
          scored.push({ entry, score: relevance.score });
        }
      }

      // Sort by score descending, then alphabetically by termsRaw
      scored.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return a.entry.termsRaw.localeCompare(b.entry.termsRaw, 'id');
      });

      return scored.map((item) => item.entry);
    }

    return result;
  }, [entries, savedOnly, savedIds, partFilter, selectedLetter, selectedRootGroup, searchQuery]);

  // Pagination calculation
  const totalFilteredCount = filteredEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / PAGE_SIZE));
  const paginatedEntries = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredEntries.slice(start, start + PAGE_SIZE);
  }, [filteredEntries, currentPage]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedLetter !== 'ALL' ||
    partFilter !== 'all' ||
    selectedRootGroup !== '' ||
    savedOnly;

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedLetter('ALL');
    setPartFilter('all');
    setSelectedRootGroup('');
    setSavedOnly(false);
  };

  const handleSelectRootGroup = (group: string) => {
    setSelectedRootGroup(group);
    // Switch alphabet to ALL to see all entries in this root group
    setSelectedLetter('ALL');
    showToast(`Memfilter rumpun akar kata: ${group}`, 'info');
  };

  const handleInsertCharToSearch = (char: string) => {
    setSearchQuery((prev) => prev + char);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col items-center bg-[#F4F9F6] dark:bg-[#051812] text-stone-900 dark:text-stone-100 font-sans transition-colors duration-200">
      {/* Toast Notification Container */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Main Top Header */}
      <Header
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        savedCount={savedIds.size}
        showSavedOnly={savedOnly}
        onToggleSavedOnly={() => setSavedOnly(!savedOnly)}
        onOpenIastGuide={() => setIsIastGuideOpen(true)}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
        totalEntries={totalEntries}
      />

      {/* Hero Header with Search & Diacritic Keyboard */}
      <HeroSearch
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onOpenRandomModal={handleOpenRandomWord}
        onOpenIastGuide={() => setIsIastGuideOpen(true)}
        totalEntries={totalEntries}
        filteredCount={totalFilteredCount}
        isSearching={searchQuery.trim().length > 0}
      />

      {/* Sticky Alphabet Index Navigation Bar */}
      <AlphabetNav
        selectedLetter={selectedLetter}
        onSelectLetter={setSelectedLetter}
        letterCounts={letterCounts}
        totalCount={totalEntries}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 min-w-0 box-border">
        {/* Filter & View Mode Toolbar */}
        <FilterToolbar
          partFilter={partFilter}
          onPartFilterChange={setPartFilter}
          selectedRootGroup={selectedRootGroup}
          onRootGroupChange={setSelectedRootGroup}
          rootGroupList={rootGroupList}
          savedOnly={savedOnly}
          onToggleSavedOnly={() => setSavedOnly(!savedOnly)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          totalFiltered={totalFilteredCount}
          totalEntries={totalEntries}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          partCounts={partCounts}
        />

        {/* Loading Spinner Skeleton */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 rounded-full border-4 border-emerald-600/20 border-t-emerald-600 animate-spin" />
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300 font-sanskrit animate-pulse">
              Memuat data leksikal Sanskerta (4.237 kosakata)...
            </p>
          </div>
        ) : paginatedEntries.length === 0 ? (
          /* Empty Search or Filter State */
          <div className="py-16 px-4 text-center rounded-2xl bg-white dark:bg-[#0c241b] border border-emerald-100 dark:border-emerald-900/60 shadow-xs max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Inbox className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-sanskrit text-lg font-bold text-emerald-950 dark:text-emerald-100">
                Tidak ada kosakata yang cocok
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                {savedOnly
                  ? 'Anda belum menyimpan kosakata ke daftar favorit. Klik ikon bookmark pada kartu kosakata untuk menyimpannya.'
                  : `Tidak ditemukan kosakata yang cocok dengan kriteria pencarian "${searchQuery}".`}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Semua Filter</span>
              </button>
              <button
                onClick={() => setIsIastGuideOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-emerald-950/40 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lihat Panduan Ejaan IAST</span>
              </button>
            </div>
          </div>
        ) : (
          /* Results Container */
          <div className="space-y-6 w-full min-w-0">
            {/* View Grid vs List */}
            {viewMode === 'cards' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 w-full min-w-0">
                {paginatedEntries.map((entry) => (
                  <DictionaryCard
                    key={entry.id}
                    entry={entry}
                    searchQuery={searchQuery}
                    isBookmarked={savedIds.has(entry.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onCopy={handleCopyWord}
                    isCopied={copiedId === entry.id}
                    onSelectRootGroup={handleSelectRootGroup}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 w-full min-w-0">
                {paginatedEntries.map((entry) => (
                  <DictionaryRow
                    key={entry.id}
                    entry={entry}
                    searchQuery={searchQuery}
                    isBookmarked={savedIds.has(entry.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onCopy={handleCopyWord}
                    isCopied={copiedId === entry.id}
                    onSelectRootGroup={handleSelectRootGroup}
                  />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-emerald-100 dark:border-emerald-900/60 w-full min-w-0">
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Menampilkan entri <strong>{((currentPage - 1) * PAGE_SIZE) + 1}</strong> hingga{' '}
                  <strong>{Math.min(currentPage * PAGE_SIZE, totalFilteredCount)}</strong> dari{' '}
                  <strong className="font-mono tabular-nums">{totalFilteredCount.toLocaleString('id-ID')}</strong> kosakata
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      scrollToTop();
                    }}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 dark:border-emerald-900/60 bg-white dark:bg-[#0c241b] text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-emerald-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Sebelumnya</span>
                  </button>

                  <div className="flex items-center gap-1 px-2 text-xs font-mono font-medium text-stone-600 dark:text-stone-300">
                    <span className="px-2 py-1 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100 font-bold">
                      {currentPage}
                    </span>
                    <span>/</span>
                    <span>{totalPages}</span>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                      scrollToTop();
                    }}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-200 dark:border-emerald-900/60 bg-white dark:bg-[#0c241b] text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-emerald-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <span>Selanjutnya</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 left-6 z-40 p-3 rounded-full bg-emerald-800 hover:bg-emerald-700 text-white shadow-lg border border-emerald-600/50 transition-all active:scale-95 cursor-pointer"
          title="Kembali ke atas"
          aria-label="Kembali ke atas halaman"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* Random Word Modal */}
      <RandomWordModal
        isOpen={isRandomWordOpen}
        onClose={() => setIsRandomWordOpen(false)}
        entry={randomEntry}
        onNextRandom={handleNextRandomWord}
        onCopy={handleCopyWord}
        onToggleBookmark={handleToggleBookmark}
        isBookmarked={randomEntry ? savedIds.has(randomEntry.id) : false}
        onSelectWord={(term) => setSearchQuery(term)}
        copiedId={copiedId}
      />

      {/* IAST Guide Modal */}
      <IastGuideModal
        isOpen={isIastGuideOpen}
        onClose={() => setIsIastGuideOpen(false)}
        onInsertChar={handleInsertCharToSearch}
      />

      {/* Footer Branding PujaShanti */}
      <Footer
        totalEntries={totalEntries}
        lastUpdated={lastUpdated}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
        dataSource={dataSource}
      />
    </div>
  );
}
