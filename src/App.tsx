import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  BookOpen,
  RotateCcw,
  ChevronDown,
  ArrowUp,
  Inbox,
  MessageSquarePlus
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import { checkIsAdminUser } from './services/feedbackService';
import { DictionaryEntry, PartFilter, ViewMode } from './types/dictionary';
import { loadDictionary, fetchAndCacheDictionary, getSavedBookmarkIds, saveBookmarkIds } from './services/dictionaryService';
import { calculateRelevance, prepareQuery } from './utils/sanskritNormalizer';
import { Header } from './components/Header';
import { HeroSearch } from './components/HeroSearch';
import { AlphabetNav } from './components/AlphabetNav';
import { FilterToolbar } from './components/FilterToolbar';
import { DictionaryCard } from './components/DictionaryCard';
import { DictionaryRow } from './components/DictionaryRow';
import { RandomWordModal } from './components/RandomWordModal';
import { IastGuideModal } from './components/IastGuideModal';
import { FeedbackModal, FeedbackPrefill } from './components/FeedbackModal';
import { SanskritChatbot } from './components/SanskritChatbot';
import { ChatSelectedEntry } from './services/chatService';
import { Footer } from './components/Footer';
import { Toast, ToastMessage } from './components/Toast';
import { OfflineIndicator } from './components/OfflineIndicator';

// Batas awal render DOM agar scroll dan performa di ponsel tetap ringan (maksimal 30 entri)
const INITIAL_VISIBLE_COUNT = 30;
const LOAD_MORE_STEP = 30;
// Jeda debounce (ms) sebelum menjalankan filter saat mengetik cepat
const SEARCH_DEBOUNCE_MS = 180;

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

  // Ref input pencarian untuk menutup keyboard virtual ponsel (blur) saat submit / ketuk hasil
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Filter & Search States (searchQuery untuk input instan, debouncedQuery untuk penyaringan)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [partFilter, setPartFilter] = useState<PartFilter>('all');
  const [selectedRootGroup, setSelectedRootGroup] = useState<string>('');
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => getSavedBookmarkIds());
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_COUNT);

  // Modals & Notifications
  const [isIastGuideOpen, setIsIastGuideOpen] = useState<boolean>(false);
  const [isRandomWordOpen, setIsRandomWordOpen] = useState<boolean>(false);
  const [randomEntry, setRandomEntry] = useState<DictionaryEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);

  // Firebase Auth & Vocabulary Feedback States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState<boolean>(false);
  const [feedbackPrefill, setFeedbackPrefill] = useState<FeedbackPrefill | null>(null);

  // Chatbot Kamus & Terjemahan States
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatSelectedEntry, setChatSelectedEntry] = useState<ChatSelectedEntry | null>(null);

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

  // Subscribe to Firebase Auth & check admin privileges
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        const adminFlag = await checkIsAdminUser(user);
        if (active) setIsAdminUser(adminFlag);
      } else {
        setIsAdminUser(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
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

  // Debounce input pencarian (180ms) agar mengetik cepat di ponsel tidak memicu filter berulang
  useEffect(() => {
    if (searchQuery === '') {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Flush filter langsung tanpa menunggu debounce saat form di-submit (Enter / tombol Cari)
  const handleSearchSubmit = useCallback(() => {
    setDebouncedQuery(searchQuery);
  }, [searchQuery]);

  // Tutup keyboard virtual ponsel saat pengguna mengetuk kartu/hasil kamus
  const dismissMobileKeyboard = useCallback(() => {
    searchInputRef.current?.blur();
  }, []);

  // Buka modal saran kosakata baru
  const handleOpenNewFeedback = useCallback(
    (prefillTerm?: string) => {
      dismissMobileKeyboard();
      setFeedbackPrefill({
        type: 'new_term',
        term: prefillTerm?.trim() || '',
      });
      setIsFeedbackOpen(true);
    },
    [dismissMobileKeyboard]
  );

  // Buka modal koreksi untuk entri kamus yang ada
  const handleSuggestCorrection = useCallback(
    (entry: DictionaryEntry) => {
      dismissMobileKeyboard();
      setFeedbackPrefill({
        type: 'correction',
        targetEntryId: entry.id,
        term: entry.termsRaw || entry.terms.join(' / '),
        definition: entry.definition,
        rootGroup: entry.rootGroup || '',
      });
      setIsFeedbackOpen(true);
    },
    [dismissMobileKeyboard]
  );

  // Buka panel chatbot dengan konteks entri kamus tertentu
  const handleOpenChatWithEntry = useCallback(
    (entry: DictionaryEntry) => {
      dismissMobileKeyboard();
      setChatSelectedEntry({
        termsRaw: entry.termsRaw || entry.terms.join(' / '),
        definition: entry.definition,
        part: entry.part,
      });
      setIsChatOpen(true);
    },
    [dismissMobileKeyboard]
  );

  // Buka panel chatbot umum
  const handleOpenGeneralChat = useCallback(() => {
    dismissMobileKeyboard();
    setIsChatOpen(true);
  }, [dismissMobileKeyboard]);

  // Compute letter counts for alphabet bar menggunakan huruf pra-indeksasi
  const letterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of entries) {
      const l = e._letterUpper ?? e.letter?.toUpperCase();
      if (l) {
        counts[l] = (counts[l] || 0) + 1;
      }
    }
    return counts;
  }, [entries]);

  // Reset jumlah item DOM ke 30 awal setiap kali filter atau kata kunci berubah
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [debouncedQuery, selectedLetter, partFilter, selectedRootGroup, savedOnly]);

  // Penyaringan & Pemeringkatan Cepat (menggunakan properti pra-indeksasi tanpa normalisasi ulang)
  const filteredEntries = useMemo(() => {
    if (!entries || entries.length === 0) return [];

    let result = entries;

    // 1. Filter kata tersimpan
    if (savedOnly) {
      result = result.filter((e) => savedIds.has(e.id));
    }

    // 2. Filter bagian arsip (Bagian 1 / 2)
    if (partFilter !== 'all') {
      result = result.filter((e) => e.part === partFilter);
    }

    // 3. Filter abjad
    if (selectedLetter !== 'ALL') {
      result = result.filter((e) => (e._letterUpper ?? e.letter?.toUpperCase()) === selectedLetter);
    }

    // 4. Filter rumpun akar kata
    if (selectedRootGroup) {
      result = result.filter((e) => e.rootGroup === selectedRootGroup);
    }

    // 5. Pencarian cerdas prioritas Istilah Sanskerta > Definisi
    const prepared = prepareQuery(debouncedQuery);
    if (prepared) {
      const scored: Array<{ entry: DictionaryEntry; score: number }> = [];

      for (let i = 0; i < result.length; i++) {
        const entry = result[i];
        const relevance = calculateRelevance(entry, prepared);
        if (relevance.score > 0) {
          scored.push({ entry, score: relevance.score });
        }
      }

      // Urutkan skor tertinggi dulu (istilah cocok selalu di atas definisi cocok)
      scored.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return a.entry.termsRaw.localeCompare(b.entry.termsRaw, 'id');
      });

      return scored.map((item) => item.entry);
    }

    return result;
  }, [entries, savedOnly, savedIds, partFilter, selectedLetter, selectedRootGroup, debouncedQuery]);

  // Batasi jumlah entri yang dirender sekaligus di DOM (30 entri awal + Muat Lebih Banyak)
  const totalFilteredCount = filteredEntries.length;
  const visibleEntries = useMemo(() => {
    return filteredEntries.slice(0, visibleCount);
  }, [filteredEntries, visibleCount]);
  const hasMoreEntries = visibleCount < totalFilteredCount;
  const remainingCount = totalFilteredCount - visibleEntries.length;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedLetter !== 'ALL' ||
    partFilter !== 'all' ||
    selectedRootGroup !== '' ||
    savedOnly;

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedLetter('ALL');
    setPartFilter('all');
    setSelectedRootGroup('');
    setSavedOnly(false);
    dismissMobileKeyboard();
  };

  const handleSelectRootGroup = (group: string) => {
    setSelectedRootGroup(group);
    setSelectedLetter('ALL');
    dismissMobileKeyboard();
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
        onOpenFeedback={() => handleOpenNewFeedback()}
        onOpenChat={handleOpenGeneralChat}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
        totalEntries={totalEntries}
      />

      {/* Hero Header with Search & Diacritic Keyboard */}
      <HeroSearch
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        inputRef={searchInputRef}
        onOpenRandomModal={handleOpenRandomWord}
        onOpenIastGuide={() => setIsIastGuideOpen(true)}
        totalEntries={totalEntries}
        filteredCount={totalFilteredCount}
        isSearching={debouncedQuery.trim().length > 0}
      />

      {/* Sticky Alphabet Index Navigation Bar */}
      <AlphabetNav
        selectedLetter={selectedLetter}
        onSelectLetter={(letter) => {
          setSelectedLetter(letter);
          dismissMobileKeyboard();
        }}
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
        ) : visibleEntries.length === 0 ? (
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
                  : `Tidak ditemukan kosakata yang cocok dengan kriteria pencarian "${debouncedQuery || searchQuery}".`}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {!savedOnly && (debouncedQuery || searchQuery).trim() && (
                <button
                  type="button"
                  onClick={() => handleOpenNewFeedback((debouncedQuery || searchQuery).trim())}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Usulkan Kosakata Ini</span>
                </button>
              )}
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
          /* Kontainer Hasil Pencarian (maksimal 30 item awal di DOM + Muat Lebih Banyak) */
          <div className="space-y-6 w-full min-w-0">
            {/* Tampilan Kartu vs Daftar Ringkas */}
            {viewMode === 'cards' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 w-full min-w-0">
                {visibleEntries.map((entry) => (
                  <DictionaryCard
                    key={entry.id}
                    entry={entry}
                    searchQuery={debouncedQuery}
                    isBookmarked={savedIds.has(entry.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onCopy={handleCopyWord}
                    isCopied={copiedId === entry.id}
                    onSelectRootGroup={handleSelectRootGroup}
                    onDismissKeyboard={dismissMobileKeyboard}
                    onSuggestCorrection={handleSuggestCorrection}
                    onAskAI={handleOpenChatWithEntry}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 w-full min-w-0">
                {visibleEntries.map((entry) => (
                  <DictionaryRow
                    key={entry.id}
                    entry={entry}
                    searchQuery={debouncedQuery}
                    isBookmarked={savedIds.has(entry.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onCopy={handleCopyWord}
                    isCopied={copiedId === entry.id}
                    onSelectRootGroup={handleSelectRootGroup}
                    onDismissKeyboard={dismissMobileKeyboard}
                    onSuggestCorrection={handleSuggestCorrection}
                    onAskAI={handleOpenChatWithEntry}
                  />
                ))}
              </div>
            )}

            {/* Kontrol Muat Lebih Banyak (Progressive DOM Rendering) */}
            <div className="flex flex-col items-center justify-center gap-3 pt-4 border-t border-emerald-100 dark:border-emerald-900/60 w-full min-w-0">
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Menampilkan <strong className="font-mono tabular-nums">{visibleEntries.length.toLocaleString('id-ID')}</strong> dari{' '}
                <strong className="font-mono tabular-nums">{totalFilteredCount.toLocaleString('id-ID')}</strong> kosakata
              </span>

              {hasMoreEntries && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#0c241b] text-emerald-900 dark:text-emerald-100 hover:bg-emerald-50 dark:hover:bg-emerald-950/80 shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Muat Lebih Banyak ({Math.min(LOAD_MORE_STEP, remainingCount).toLocaleString('id-ID')} lagi)
                  </span>
                </button>
              )}
            </div>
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
        onSelectWord={(term) => {
          setSearchQuery(term);
          setDebouncedQuery(term);
        }}
        copiedId={copiedId}
      />

      {/* IAST Guide Modal */}
      <IastGuideModal
        isOpen={isIastGuideOpen}
        onClose={() => setIsIastGuideOpen(false)}
        onInsertChar={handleInsertCharToSearch}
      />

      {/* Vocabulary Feedback & Suggestion Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        user={currentUser}
        authReady={authReady}
        isAdmin={isAdminUser}
        prefill={feedbackPrefill}
        onShowToast={showToast}
      />

      {/* Footer Branding PujaShanti */}
      <Footer
        totalEntries={totalEntries}
        lastUpdated={lastUpdated}
        onRefreshData={handleRefreshData}
        isRefreshing={isRefreshing}
        dataSource={dataSource}
        onOpenFeedback={() => handleOpenNewFeedback()}
      />

      {/* Indikator Mode Luring */}
      <OfflineIndicator />

      {/* Chatbot Asisten Kamus & Terjemahan Sanskerta (Wajib Login Google) */}
      <SanskritChatbot
        isOpen={isChatOpen}
        onOpen={handleOpenGeneralChat}
        onClose={() => setIsChatOpen(false)}
        user={currentUser}
        authReady={authReady}
        selectedEntry={chatSelectedEntry}
        onClearSelectedEntry={() => setChatSelectedEntry(null)}
        onShowToast={showToast}
      />
    </div>
  );
}
