import React from 'react';
import { RotateCcw, ExternalLink, Heart, ShieldCheck, Database, MessageSquarePlus } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  totalEntries: number;
  lastUpdated?: string;
  onRefreshData: () => void;
  onOpenFeedback: () => void;
  isRefreshing: boolean;
  dataSource: 'network' | 'cache' | 'emergency_seed';
}

export const Footer: React.FC<FooterProps> = ({
  totalEntries,
  lastUpdated,
  onRefreshData,
  onOpenFeedback,
  isRefreshing,
  dataSource,
}) => {
  const formattedDate = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <footer className="mt-16 w-full max-w-full overflow-x-hidden bg-white dark:bg-[#071913] border-t border-emerald-100 dark:border-emerald-900/60 text-stone-600 dark:text-stone-300 transition-colors">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 min-w-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 pb-8 border-b border-stone-200 dark:border-emerald-950 min-w-0">
          {/* Col 1: Brand & Identity */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="https://pujashanti.semaramedia.web.id/wp-content/uploads/2026/11/svg-logo-pujashanti-500x500-1.svg"
                alt="Logo PujaShanti Semara Media"
                width="32"
                height="32"
                referrerPolicy="no-referrer"
                className="w-8 h-8 shrink-0 rounded-full object-contain bg-emerald-950/5 dark:bg-white/95 border border-emerald-700/20"
              />
              <span className="font-sanskrit text-lg font-bold text-emerald-950 dark:text-emerald-100">
                Kamus Sanskerta PujaShanti
              </span>
            </div>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 leading-relaxed">
              Direktori leksikal Sanskerta–Indonesia digital berstandar transliterasi IAST Universal untuk mempermudah pemahaman sastra, kitab suci, dan filosofi spiritual Hindu Nusantara.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Transliterasi IAST Universal Fonetik</span>
            </div>
          </div>

          {/* Col 2: Sumber & Kredit Kuratorial */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
              Kredit & Sumber Terbuka
            </h4>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              Disusun oleh <strong>Tim PujaShanti</strong> berdasarkan arsip sumber terbuka <em>sacred-texts.com</em> (Ralph T.H. Griffith) dengan standar transliterasi IAST Universal.
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Didukung infrastruktur Edge Cloudflare Worker KV dengan penyimpanan luring (offline cache) lokal.
            </p>
          </div>

          {/* Col 3: Sinkronisasi & Portal Semara Media */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
              Sinkronisasi Data
            </h4>
            <div className="p-3 bg-stone-50 dark:bg-[#0c241b] rounded-lg border border-stone-200 dark:border-emerald-900/60 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Total Database:</span>
                </span>
                <span className="font-mono font-semibold text-stone-800 dark:text-stone-100 tabular-nums">
                  {totalEntries.toLocaleString('id-ID')} Kosakata
                </span>
              </div>

              {formattedDate && (
                <div className="text-[11px] text-stone-500 dark:text-stone-400">
                  Sinkronisasi: {formattedDate} ({dataSource === 'cache' ? 'Cache Luring' : 'Server Langsung'})
                </div>
              )}

              <button
                onClick={onRefreshData}
                disabled={isRefreshing}
                className="w-full mt-1.5 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-all disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Menyinkronkan...' : 'Muat Ulang Data dari Server'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://pujashanti.semaramedia.web.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1"
            >
              <span>Portal PujaShanti</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://pujashanti.semaramedia.web.id/gita"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1"
            >
              <span>Bhagawad Gita Online</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://sacred-texts.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1"
            >
              <span>Arsip Sacred-Texts</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onOpenFeedback}
              className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors flex items-center gap-1 cursor-pointer font-medium"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Usulkan Kosakata / Koreksi</span>
            </button>
            <PWAInstallButton variant="footer" />
          </div>

          <div className="flex items-center gap-1 text-stone-400 dark:text-stone-500">
            <span>© {new Date().getFullYear()} PujaShanti Semara Media</span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1">
              Dibuat dengan <Heart className="w-3 h-3 text-rose-500 fill-current" /> untuk literasi spiritual
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
