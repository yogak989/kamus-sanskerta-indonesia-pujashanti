import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile-menu' | 'footer';
  onAfterAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onAfterAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Sembunyikan jika aplikasi sudah berjalan dalam mode standalone (terinstal)
  if (isInstalled) {
    return null;
  }

  // Hanya tampil jika browser mendukung prompt instalasi atau perangkat iOS
  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterAction?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const renderButton = () => {
    if (variant === 'mobile-menu') {
      return (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center gap-2 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:text-emerald-800 text-left cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isIOS ? 'Instal Aplikasi (iPhone/iPad)' : 'Instal Aplikasi Kamus'}</span>
        </button>
      );
    }

    if (variant === 'footer') {
      return (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-emerald-950 font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Instal Aplikasi Web</span>
        </button>
      );
    }

    // variant === 'header'
    return (
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
        title="Instal Kamus Sanskerta PujaShanti ke perangkat Anda"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Instal App</span>
      </button>
    );
  };

  return (
    <>
      {renderButton()}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0c241b] border border-emerald-100 dark:border-emerald-900/60 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-emerald-900 text-white">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm sm:text-base font-semibold font-sanskrit">
                  Instal di iPhone / iPad
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-800/80 cursor-pointer"
                aria-label="Tutup panduan instalasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              <p>
                Pasang <strong>Kamus Sanskerta PujaShanti</strong> ke layar utama untuk akses cepat dan penggunaan luring:
              </p>
              <ol className="space-y-3">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Ketuk ikon <strong className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300"><Share className="w-3.5 h-3.5" /> Bagikan (Share)</strong> pada bilah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Gulir ke bawah dan pilih <strong className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300"><PlusSquare className="w-3.5 h-3.5" /> Tambahkan ke Layar Utama</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => {
                  setShowIOSGuide(false);
                  onAfterAction?.();
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
