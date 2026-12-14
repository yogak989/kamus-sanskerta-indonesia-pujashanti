import React, { useState } from 'react';
import { Sun, Moon, Bookmark, RotateCcw, BookOpen, ExternalLink, Menu, X, MessageSquarePlus, Bot } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  savedCount: number;
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  onOpenIastGuide: () => void;
  onOpenFeedback: () => void;
  onOpenChat?: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  totalEntries: number;
}

export const Header: React.FC<HeaderProps> = ({
  isDarkMode,
  onToggleDarkMode,
  savedCount,
  showSavedOnly,
  onToggleSavedOnly,
  onOpenIastGuide,
  onOpenFeedback,
  onOpenChat,
  onRefreshData,
  isRefreshing,
  totalEntries,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full max-w-full bg-white/95 dark:bg-[#071913]/95 backdrop-blur-md border-b border-emerald-100 dark:border-emerald-900/60 transition-colors">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8 min-w-0">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          <a
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 group focus:outline-hidden min-w-0 max-w-full"
          >
            {/* Official PujaShanti Brand Logo */}
            <img
              src="https://pujashanti.semaramedia.web.id/wp-content/uploads/2026/11/svg-logo-pujashanti-500x500-1.svg"
              alt="Logo PujaShanti Semara Media"
              width="36"
              height="36"
              referrerPolicy="no-referrer"
              className="w-9 h-9 shrink-0 rounded-full object-contain bg-emerald-950/5 dark:bg-white/95 shadow-xs border border-emerald-700/20 dark:border-emerald-700/40 group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-sanskrit font-bold text-sm sm:text-lg text-emerald-950 dark:text-emerald-100 tracking-tight leading-none truncate">
                Kamus Sanskerta PujaShanti
              </span>
              <span className="text-[11px] text-stone-500 dark:text-emerald-400/80 font-medium tracking-normal mt-0.5 whitespace-nowrap hidden sm:inline">
                {totalEntries > 0 ? `${totalEntries.toLocaleString('id-ID')} Kosakata IAST` : 'Direktori Leksikal Digital'}
              </span>
            </div>
          </a>
        </div>

        {/* Zone 2: Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300">
          <a
            href="https://pujashanti.semaramedia.web.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Portal PujaShanti</span>
            <ExternalLink className="w-3 h-3 text-stone-400" />
          </a>

          <a
            href="https://pujashanti.semaramedia.web.id/gita"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Bhagawad Gita Online</span>
            <ExternalLink className="w-3 h-3 text-stone-400" />
          </a>

          <button
            onClick={onOpenIastGuide}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Panduan IAST</span>
          </button>

          <button
            onClick={onOpenFeedback}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Usul Kosakata</span>
          </button>

          {onOpenChat && (
            <button
              onClick={onOpenChat}
              className="hover:text-emerald-700 dark:hover:text-amber-300 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 text-amber-500" />
              <span>Tanya AI</span>
            </button>
          )}

          <button
            onClick={onToggleSavedOnly}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              showSavedOnly
                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'hover:text-emerald-700 dark:hover:text-emerald-400'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current text-amber-600 dark:text-amber-400' : 'text-stone-400'}`} />
            <span>Tersimpan</span>
            {savedCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-700 dark:bg-emerald-600 text-white">
                {savedCount}
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Actions (Install PWA + Refresh + Dark Mode Toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          {/* Refresh Cache Button */}
          <button
            onClick={onRefreshData}
            disabled={isRefreshing}
            className="p-2 text-stone-600 dark:text-stone-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg border border-stone-200 dark:border-emerald-900/60 transition-colors"
            title="Muat ulang data dari server Cloudflare Worker"
            aria-label="Muat ulang data kamus"
          >
            <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={onToggleDarkMode}
            className="p-2 text-stone-600 dark:text-amber-300 hover:text-emerald-700 dark:hover:text-amber-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg border border-stone-200 dark:border-emerald-900/60 transition-colors"
            title={isDarkMode ? 'Beralih ke Mode Terang (PujaShanti Emerald)' : 'Beralih ke Mode Gelap (Deep Emerald Slate)'}
            aria-label="Toggle tema tampilan"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Mobile menu toggle button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-stone-600 dark:text-stone-300 hover:text-emerald-700 dark:hover:text-emerald-400 rounded-lg border border-stone-200 dark:border-emerald-900/60"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pt-3 pb-4 border-t border-emerald-100 dark:border-emerald-900/60 bg-white dark:bg-[#0c241b] space-y-2">
          <a
            href="https://pujashanti.semaramedia.web.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between py-2 text-sm text-stone-700 dark:text-stone-200 hover:text-emerald-700"
          >
            <span>Portal Utama PujaShanti</span>
            <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
          </a>
          <a
            href="https://pujashanti.semaramedia.web.id/gita"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between py-2 text-sm text-stone-700 dark:text-stone-200 hover:text-emerald-700"
          >
            <span>Bhagawad Gita Online</span>
            <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
          </a>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenIastGuide();
            }}
            className="w-full flex items-center gap-2 py-2 text-sm text-stone-700 dark:text-stone-200 hover:text-emerald-700 text-left"
          >
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>Panduan Transliterasi IAST</span>
          </button>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenFeedback();
            }}
            className="w-full flex items-center gap-2 py-2 text-sm text-stone-700 dark:text-stone-200 hover:text-emerald-700 text-left"
          >
            <MessageSquarePlus className="w-4 h-4 text-emerald-600" />
            <span>Usulkan / Perbaiki Kosakata</span>
          </button>
          {onOpenChat && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenChat();
              }}
              className="w-full flex items-center gap-2 py-2 text-sm text-stone-700 dark:text-stone-200 hover:text-emerald-700 text-left"
            >
              <Bot className="w-4 h-4 text-amber-500" />
              <span>Asisten AI &amp; Terjemahan Kalimat</span>
            </button>
          )}
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onToggleSavedOnly();
            }}
            className="w-full flex items-center justify-between py-2 text-sm text-stone-700 dark:text-stone-200 hover:text-emerald-700 text-left"
          >
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-500" />
              <span>Kata Tersimpan ({savedCount})</span>
            </div>
            {showSavedOnly && <span className="text-xs font-semibold text-emerald-600">Aktif</span>}
          </button>
          <PWAInstallButton
            variant="mobile-menu"
            onAfterAction={() => setMobileMenuOpen(false)}
          />
        </div>
      )}
    </header>
  );
};
