import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  X,
  Send,
  LogIn,
  LogOut,
  Copy,
  Check,
  Sparkles,
  Languages,
  BookOpen,
  ShieldAlert,
  Loader2,
  Trash2,
} from 'lucide-react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  CHAT_DIACRITIC_CHARS,
  ChatAuthError,
  ChatMode,
  ChatSelectedEntry,
  sendChatMessage,
} from '../services/chatService';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: ChatMode;
  entryLabel?: string;
  isError?: boolean;
}

interface SanskritChatbotProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  selectedEntry: ChatSelectedEntry | null;
  onClearSelectedEntry: () => void;
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

/**
 * Merender teks balasan AI dengan aman (tanpa innerHTML) agar mudah dibaca di ponsel,
 * mendukung baris bernomor, poin bullet, dan penebalan **teks**.
 */
function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-emerald-950 dark:text-emerald-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-stone-800 dark:text-stone-200 break-words">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={index} className="h-1" />;
        }

        // Heading markdown sederhana (### / ##)
        if (/^#{1,3}\s+/.test(line)) {
          const heading = line.replace(/^#{1,3}\s+/, '');
          return (
            <p
              key={index}
              className="font-semibold text-emerald-800 dark:text-emerald-300 pt-1"
            >
              {renderInlineBold(heading)}
            </p>
          );
        }

        // Bullet list (- atau *)
        if (/^[-*]\s+/.test(line)) {
          const content = line.replace(/^[-*]\s+/, '');
          return (
            <div key={index} className="flex items-start gap-1.5 pl-1">
              <span className="text-amber-600 dark:text-amber-400 font-bold mt-0.5">•</span>
              <span className="flex-1 min-w-0">{renderInlineBold(content)}</span>
            </div>
          );
        }

        // Numbered list (1. 2. 3.)
        const numberedMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={index} className="flex items-start gap-1.5 pl-0.5">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                {numberedMatch[1]}
              </span>
              <span className="flex-1 min-w-0">{renderInlineBold(numberedMatch[2])}</span>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export const SanskritChatbot: React.FC<SanskritChatbotProps> = ({
  isOpen,
  onOpen,
  onClose,
  user,
  authReady,
  selectedEntry,
  onClearSelectedEntry,
  onShowToast,
}) => {
  // Mode default: "lookup" (Tanya Kata / Makna) atau "translate" (Terjemahkan Kalimat)
  const [mode, setMode] = useState<ChatMode>('lookup');
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Status autentikasi & error login Google di dalam panel chatbot
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isPopupHelpVisible, setIsPopupHelpVisible] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const chatInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll otomatis ke balasan terbaru saat pesan bertambah
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  // Reset status sesi kedaluwarsa saat pengguna berhasil login ulang
  useEffect(() => {
    if (user) {
      setSessionExpired(false);
      setAuthError(null);
      setIsPopupHelpVisible(false);
    }
  }, [user]);

  // Saat ada entri kamus yang dipilih dari kartu, arahkan ke mode Tanya Kata
  useEffect(() => {
    if (selectedEntry) {
      setMode('lookup');
    }
  }, [selectedEntry]);

  // Sisipkan karakter diakritik IAST tepat di posisi kursor input chat
  const handleInsertDiacritic = (char: string) => {
    const input = chatInputRef.current;
    if (!input) {
      setInputValue((prev) => prev + char);
      return;
    }
    const start = input.selectionStart ?? inputValue.length;
    const end = input.selectionEnd ?? inputValue.length;
    const nextVal = inputValue.slice(0, start) + char + inputValue.slice(end);
    setInputValue(nextVal);

    window.setTimeout(() => {
      input.focus();
      const nextPos = start + char.length;
      input.setSelectionRange(nextPos, nextPos);
    }, 10);
  };

  // Proses Login dengan Google menggunakan Firebase Auth (signInWithPopup)
  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setIsPopupHelpVisible(false);

    try {
      await signInWithPopup(auth, googleProvider);
      setSessionExpired(false);
      onShowToast('Berhasil login dengan Google untuk Chatbot PujaShanti!', 'success');
    } catch (err: unknown) {
      console.error('Chatbot Google Sign-In failed:', err);
      const authErr = err as { code?: string; message?: string };
      const code = authErr?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${host}" belum terdaftar di Authorized Domains Firebase Authentication (${code}).`
        );
      } else if (code === 'auth/popup-blocked') {
        setIsPopupHelpVisible(true);
        setAuthError(
          `Popup login Google diblokir browser (${code}). Izinkan popup atau buka aplikasi di tab baru.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setIsPopupHelpVisible(true);
        setAuthError(
          `Login Google dibatalkan atau jendela popup tertutup (${code}). Silakan coba lagi.`
        );
      } else {
        setIsPopupHelpVisible(true);
        setAuthError(
          `Login Google gagal${code ? ` (${code})` : ''}. Silakan coba lagi.`
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  // Keluar atau ganti akun Google aktif di header panel chatbot
  const handleLogoutOrSwitch = async () => {
    try {
      await signOut(auth);
      setSessionExpired(false);
      setAuthError(null);
      onShowToast('Anda telah keluar dari sesi akun Chatbot.', 'info');
    } catch (err) {
      console.error('Chatbot sign out error:', err);
      onShowToast('Gagal keluar dari akun Google.', 'warning');
    }
  };

  // Salin balasan AI / hasil terjemahan ke clipboard
  const handleCopyReply = (msg: ChatMessage) => {
    navigator.clipboard
      .writeText(msg.text)
      .then(() => {
        setCopiedMsgId(msg.id);
        onShowToast('Hasil jawaban AI berhasil disalin!', 'success');
        window.setTimeout(() => setCopiedMsgId(null), 2200);
      })
      .catch(() => {
        onShowToast('Gagal menyalin teks ke clipboard.', 'warning');
      });
  };

  // Kirim pertanyaan atau kalimat pendek Sanskerta ke POST /api/chat
  const submitMessage = async (rawText: string, overrideMode?: ChatMode) => {
    const cleanText = rawText.trim();
    if (!cleanText || isSending) return;

    // Tutup keyboard virtual di HP otomatis saat pesan dikirim
    chatInputRef.current?.blur();

    if (!user) {
      setSessionExpired(true);
      return;
    }

    const activeMode = overrideMode || mode;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: cleanText,
      mode: activeMode,
      entryLabel: selectedEntry?.termsRaw,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const response = await sendChatMessage(user, {
        message: cleanText,
        mode: activeMode,
        selectedEntry: selectedEntry || null,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: response.reply,
        mode: response.mode,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      if (err instanceof ChatAuthError && err.status === 401) {
        // Jika server mengembalikan 401 atau token kedaluwarsa, minta pengguna login ulang dengan rapi
        setSessionExpired(true);
        setAuthError(err.message);
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            text: err.message,
            mode: activeMode,
            isError: true,
          },
        ]);
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Maaf, terjadi gangguan saat memproses permintaan Anda.';
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            text: message,
            mode: activeMode,
            isError: true,
          },
        ]);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(inputValue);
  };

  // Tombol melayang saat panel chatbot tertutup
  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#0c2444] hover:bg-[#091c36] dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white shadow-xl border border-emerald-500/40 transition-all active:scale-95 cursor-pointer"
        aria-label="Buka Asisten Chatbot Kamus Sanskerta"
        title="Buka Asisten AI Kamus & Terjemahan Sanskerta"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
        <Bot className="w-5 h-5 text-emerald-300 shrink-0" />
        <span className="text-xs sm:text-sm font-semibold tracking-tight">
          Tanya AI &amp; Terjemahan
        </span>
      </button>
    );
  }

  const needsGoogleLogin = !authReady || !user || sessionExpired;

  return (
    <aside
      aria-label="Asisten Chatbot Kamus Sanskerta PujaShanti"
      className="fixed inset-x-2 bottom-2 top-16 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[420px] sm:h-[620px] sm:max-h-[85vh] z-50 flex flex-col rounded-2xl bg-white dark:bg-[#0c241b] border border-emerald-200 dark:border-emerald-900/70 shadow-2xl overflow-hidden animate-in fade-in duration-200"
    >
      {/* Header Panel Chatbot (Deep Navy #0c2444 + Aksen Emerald & Amber) */}
      <div className="bg-[#0c2444] text-white px-4 py-3 border-b border-emerald-700/50 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-600/25 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sanskrit text-sm sm:text-base font-bold leading-tight truncate">
                Asisten Sanskerta PujaShanti
              </h2>
              <p className="text-[11px] text-emerald-200 truncate">
                Tanya Makna &amp; Terjemahkan Kalimat Pendek
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-amber-300 hover:bg-white/10 transition-colors cursor-pointer"
                title="Bersihkan riwayat percakapan"
                aria-label="Bersihkan percakapan"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Tutup panel chatbot"
              aria-label="Tutup panel chatbot"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Akun Google & Tombol Keluar / Ganti Akun */}
        {user && (
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Avatar pengguna'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full border border-emerald-400/60 shrink-0 object-cover"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <span className="truncate text-emerald-100 font-medium">
                {user.displayName || user.email}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogoutOrSwitch}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-amber-300 font-semibold shrink-0 transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Keluar / Ganti Akun</span>
            </button>
          </div>
        )}
      </div>

      {/* Konten Utama: Wajib Login Google atau Percakapan Chatbot */}
      {needsGoogleLogin ? (
        <div className="flex-1 overflow-y-auto p-5 flex flex-col items-center justify-center text-center space-y-4 bg-[#F4F9F6] dark:bg-[#051812]">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
            {sessionExpired ? (
              <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            ) : (
              <LogIn className="w-6 h-6" />
            )}
          </div>

          <div className="space-y-1.5 max-w-xs">
            <h3 className="font-sanskrit text-base font-bold text-emerald-950 dark:text-emerald-100">
              {sessionExpired
                ? 'Sesi Login Google Perlu Diperbarui'
                : 'Login dengan Google Diperlukan'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {sessionExpired
                ? 'Sesi token login Google Anda telah kedaluwarsa atau ditolak server (401). Silakan login ulang untuk melanjutkan.'
                : 'Fitur Chatbot Kamus & Terjemahan Kalimat Sanskerta memerlukan Login dengan Google untuk menjaga kuota AI.'}
            </p>
          </div>

          {authError && (
            <div className="w-full max-w-xs p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-left space-y-1.5">
              <p className="text-xs text-rose-700 dark:text-rose-300 font-medium break-words leading-relaxed">
                {authError}
              </p>
              {isPopupHelpVisible && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-semibold text-emerald-700 dark:text-emerald-300 underline"
                >
                  Buka aplikasi di tab browser baru
                </a>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={!authReady || isSigningIn}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
          >
            {isSigningIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>
              {!authReady
                ? 'Memeriksa sesi...'
                : isSigningIn
                  ? 'Menghubungkan Google...'
                  : sessionExpired
                    ? 'Login Ulang dengan Google'
                    : 'Login dengan Google'}
            </span>
          </button>
        </div>
      ) : (
        <>
          {/* Pilihan Cepat Mode Chatbot & Konteks Entri Kamus */}
          <div className="px-3.5 py-2.5 bg-stone-50 dark:bg-[#071913] border-b border-emerald-100 dark:border-emerald-900/60 shrink-0 space-y-2">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-200/70 dark:bg-[#0c241b]">
              <button
                type="button"
                onClick={() => setMode('lookup')}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'lookup'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Tanya Kata / Makna</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('translate')}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'translate'
                    ? 'bg-amber-500 text-[#0c2444] shadow-xs'
                    : 'text-stone-600 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-200'
                }`}
              >
                <Languages className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Terjemahkan Kalimat</span>
              </button>
            </div>

            {selectedEntry && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-[11px]">
                <span className="truncate text-emerald-900 dark:text-emerald-200">
                  Konteks: <strong className="font-sanskrit">{selectedEntry.termsRaw}</strong>
                </span>
                <button
                  type="button"
                  onClick={onClearSelectedEntry}
                  className="text-stone-500 hover:text-rose-600 dark:text-stone-400 shrink-0 cursor-pointer"
                  title="Hapus konteks entri"
                  aria-label="Hapus konteks entri"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Daftar Pesan Percakapan */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F4F9F6] dark:bg-[#051812]">
            {messages.length === 0 ? (
              <div className="p-4 rounded-xl bg-white dark:bg-[#0c241b] border border-emerald-100 dark:border-emerald-900/60 space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Om Swastyastu! Ada yang bisa dibantu?</span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  Pilih mode <strong>Tanya Kata / Makna</strong> untuk memahami kosakata &amp; akar kata, atau <strong>Terjemahkan Kalimat</strong> untuk menerjemahkan frasa/kalimat pendek Sanskerta (IAST maupun Devanagari).
                </p>
                <div className="flex flex-col gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      submitMessage('Satyam eva jayate (सत्यमेव जयते)', 'translate')
                    }
                    className="text-left px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-[11px] font-medium text-amber-950 dark:text-amber-200 transition-colors cursor-pointer"
                  >
                    Contoh Terjemahkan Kalimat: <strong>Satyam eva jayate (सत्यमेव जयते)</strong>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      submitMessage(
                        'Apa makna kata Śānti dan kaitannya dalam tradisi Hindu Bali?',
                        'lookup'
                      )
                    }
                    className="text-left px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-[11px] font-medium text-emerald-900 dark:text-emerald-200 transition-colors cursor-pointer"
                  >
                    Contoh Tanya Makna: <strong>Makna Śānti dalam Hindu Bali</strong>
                  </button>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-xs ${
                      msg.role === 'user'
                        ? 'bg-[#0c2444] text-white rounded-br-sm'
                        : msg.isError
                          ? 'bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-bl-sm'
                          : 'bg-white dark:bg-[#0c241b] border border-emerald-100 dark:border-emerald-900/60 rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] text-amber-300 font-semibold uppercase tracking-wide">
                          <span>
                            {msg.mode === 'translate' ? 'Terjemahkan Kalimat' : 'Tanya Kata'}
                          </span>
                          {msg.entryLabel && <span>· {msg.entryLabel}</span>}
                        </div>
                        <p className="text-xs sm:text-[13px] leading-relaxed break-words">
                          {msg.text}
                        </p>
                      </div>
                    ) : msg.isError ? (
                      <p className="text-xs leading-relaxed break-words">{msg.text}</p>
                    ) : (
                      <div className="space-y-2">
                        <FormattedReply text={msg.text} />
                        <div className="flex items-center justify-end pt-1.5 border-t border-stone-100 dark:border-emerald-950">
                          <button
                            type="button"
                            onClick={() => handleCopyReply(msg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 transition-colors cursor-pointer"
                          >
                            {copiedMsgId === msg.id ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin Hasil</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {isSending && (
              <div className="flex items-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white dark:bg-[#0c241b] border border-emerald-100 dark:border-emerald-900/60 inline-flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 shadow-xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                  <span>
                    {mode === 'translate'
                      ? 'Menerjemahkan kalimat Sanskerta...'
                      : 'Menyiapkan penjelasan...'}
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Bilah Diakritik Sanskerta & Form Input Chat */}
          <div className="p-3 bg-white dark:bg-[#0c241b] border-t border-emerald-100 dark:border-emerald-900/60 shrink-0 space-y-2">
            {/* Tombol sisip cepat karakter diakritik Sanskerta (IAST) */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
              {CHAT_DIACRITIC_CHARS.map((char) => (
                <button
                  key={char}
                  type="button"
                  onClick={() => handleInsertDiacritic(char)}
                  className="px-2 py-1 min-w-[28px] rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-[#071913] hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-sanskrit font-semibold text-emerald-900 dark:text-emerald-200 shrink-0 cursor-pointer transition-colors"
                  title={`Sisipkan huruf ${char}`}
                >
                  {char}
                </button>
              ))}
            </div>

            <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
              <input
                ref={chatInputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                maxLength={800}
                enterKeyHint="send"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={
                  mode === 'translate'
                    ? 'Tulis kalimat pendek Sanskerta (IAST/Devanagari)...'
                    : 'Tanyakan arti kata atau konsep Sanskerta...'
                }
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-emerald-800 bg-stone-50 dark:bg-[#071913] text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isSending}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                aria-label="Kirim pesan"
                title="Kirim pesan"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </>
      )}
    </aside>
  );
};
