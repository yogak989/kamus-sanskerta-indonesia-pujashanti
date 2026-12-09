import React from 'react';
import { X, BookOpen, Volume2 } from 'lucide-react';

interface IastGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertChar?: (char: string) => void;
}

export const IastGuideModal: React.FC<IastGuideModalProps> = ({ isOpen, onClose, onInsertChar }) => {
  if (!isOpen) return null;

  const playSound = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'hi-IN'; // closest available engine to Sanskrit phonetics
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  const vowels = [
    { char: 'a', sound: 'Pendek seperti "a" pada "kabar"', example: 'Artha' },
    { char: 'ā', sound: 'Panjang (2 ketukan) seperti "a" pada "ayah"', example: 'Ātman' },
    { char: 'i', sound: 'Pendek seperti "i" pada "ini"', example: 'Indra' },
    { char: 'ī', sound: 'Panjang seperti "i" pada "pipi"', example: 'Gītā' },
    { char: 'u', sound: 'Pendek seperti "u" pada "guru"', example: 'Guru' },
    { char: 'ū', sound: 'Panjang seperti "u" pada "susu"', example: 'Rūpa' },
    { char: 'ṛ', sound: 'Vokalik bergetar, mirip "ri" atau "re" lidah melengkung', example: 'Kṛṣṇa' },
    { char: 'ṝ', sound: 'Versi panjang dari ṛ (jarang digunakan)', example: 'Pitṝn' },
    { char: 'ḷ', sound: 'Vokalik berdesis mirip "li"', example: 'Kḷpta' },
  ];

  const consonants = [
    { char: 'ś', sound: 'S palatal mendesis lembut (seperti "sh" / "sy")', example: 'Śānti, Śiva' },
    { char: 'ṣ', sound: 'S retrofleks, ujung lidah ditekuk ke langit-langit mulut', example: 'Mokṣa, Viṣṇu' },
    { char: 'ṇ', sound: 'N retrofleks, lidah ke langit-langit mulut', example: 'Kṛṣṇa, Prāṇa' },
    { char: 'ñ', sound: 'N palatal, seperti "ny" dalam Bahasa Indonesia', example: 'Jñāna, Yajña' },
    { char: 'ṅ', sound: 'N velar, seperti "ng" dalam "sungai"', example: 'Gaṅgā' },
    { char: 'ṭ / ṭh', sound: 'T retrofleks keras dengan hembusan nafas', example: 'Kūṭastha' },
    { char: 'ḍ / ḍh', sound: 'D retrofleks keras', example: 'Daṇḍa' },
    { char: 'ṃ (ṁ)', sound: 'Anusvāra: bunyi dengung hidung m/ng di akhir suku kata', example: 'Om / Aum, Mokṣaṃ' },
    { char: 'ḥ', sound: 'Visarga: hembusan nafas "h" halus di akhir kata', example: 'Namaḥ, Śāntiḥ' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-[#0c241b] rounded-2xl shadow-2xl border border-emerald-100 dark:border-emerald-900/60 flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-emerald-900 text-white border-b border-emerald-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-lg font-semibold leading-tight font-sanskrit">Panduan Transliterasi IAST</h3>
              <p className="text-xs text-emerald-200">International Alphabet of Sanskrit Transliteration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-emerald-300 hover:text-white rounded-lg hover:bg-emerald-800/80 transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-stone-800 dark:text-stone-200 text-sm">
          {/* Note Box */}
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed">
            <strong className="font-semibold text-emerald-800 dark:text-emerald-300">Tips Pencarian Cerdas:</strong> Kamus ini telah dilengkapi dengan normalizer diakritik otomatis. Anda dapat mengetik huruf biasa (misal: <em>santi</em>, <em>shanti</em>, <em>atman</em>, <em>moksa</em>, <em>krsna</em>) dan sistem tetap menemukan istilah berdiakritik <strong>Śānti</strong>, <strong>Ātman</strong>, <strong>Mokṣa</strong>, dan <strong>Kṛṣṇa</strong>.
          </div>

          {/* Vowels Section */}
          <div>
            <h4 className="font-semibold text-base text-emerald-900 dark:text-emerald-300 mb-3 flex items-center gap-2">
              <span>Vokal (Svara) & Tanda Panjang</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {vowels.map((item) => (
                <div
                  key={item.char}
                  className="flex items-start justify-between p-3 rounded-lg border border-stone-200 dark:border-emerald-900/50 bg-stone-50/50 dark:bg-[#112d22]/50 hover:border-emerald-300 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-sanskrit text-xl font-bold text-emerald-800 dark:text-emerald-300">
                        {item.char}
                      </span>
                      <span className="text-xs text-stone-500 dark:text-stone-400">Contoh: <strong>{item.example}</strong></span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300">{item.sound}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => playSound(item.example)}
                      className="p-1.5 text-stone-400 hover:text-emerald-600 dark:hover:text-emerald-300 rounded"
                      title={`Dengarkan contoh ${item.example}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    {onInsertChar && (
                      <button
                        onClick={() => {
                          onInsertChar(item.char);
                          onClose();
                        }}
                        className="px-2 py-1 text-xs font-semibold bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/60 dark:hover:bg-emerald-800 text-emerald-800 dark:text-emerald-200 rounded"
                        title="Sisipkan ke pencarian"
                      >
                        Pakai
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consonants Section */}
          <div>
            <h4 className="font-semibold text-base text-emerald-900 dark:text-emerald-300 mb-3 flex items-center gap-2">
              <span>Konsonan Khusus & Tanda Modifikasi (Vyañjana)</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {consonants.map((item) => (
                <div
                  key={item.char}
                  className="flex items-start justify-between p-3 rounded-lg border border-stone-200 dark:border-emerald-900/50 bg-stone-50/50 dark:bg-[#112d22]/50 hover:border-emerald-300 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-sanskrit text-xl font-bold text-emerald-800 dark:text-emerald-300">
                        {item.char}
                      </span>
                      <span className="text-xs text-stone-500 dark:text-stone-400">Contoh: <strong>{item.example}</strong></span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300">{item.sound}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => playSound(item.example.split(',')[0].trim())}
                      className="p-1.5 text-stone-400 hover:text-emerald-600 dark:hover:text-emerald-300 rounded"
                      title={`Dengarkan contoh ${item.example}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    {onInsertChar && (
                      <button
                        onClick={() => {
                          onInsertChar(item.char.charAt(0));
                          onClose();
                        }}
                        className="px-2 py-1 text-xs font-semibold bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/60 dark:hover:bg-emerald-800 text-emerald-800 dark:text-emerald-200 rounded"
                        title="Sisipkan ke pencarian"
                      >
                        Pakai
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-stone-100 dark:bg-[#071913] border-t border-stone-200 dark:border-emerald-950 flex items-center justify-between">
          <span className="text-xs text-stone-500 dark:text-stone-400">PujaShanti Semara Media · Arsip Terbuka Griffith</span>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
          >
            Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
};
