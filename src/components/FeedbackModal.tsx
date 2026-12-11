import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MessageSquarePlus,
  Send,
  LogIn,
  LogOut,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  ShieldCheck,
  PenLine,
  PlusCircle,
} from 'lucide-react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { IAST_KEYBOARD_CHARS } from '../utils/sanskritNormalizer';
import {
  SUGGESTION_LIMITS,
  SuggestionStatus,
  SuggestionType,
  VocabularySuggestion,
  submitVocabularySuggestion,
  fetchMySuggestions,
  fetchAllSuggestionsForAdmin,
  reviewSuggestionAsAdmin,
  deleteSuggestion,
} from '../services/feedbackService';

export interface FeedbackPrefill {
  type: SuggestionType;
  term?: string;
  definition?: string;
  rootGroup?: string;
  targetEntryId?: string;
}

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  prefill?: FeedbackPrefill | null;
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

type ModalTab = 'form' | 'history' | 'admin';

const STATUS_META: Record<
  SuggestionStatus,
  { label: string; icon: React.ReactNode; badgeClass: string }
> = {
  pending: {
    label: 'Menunggu Tinjauan',
    icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800',
  },
  reviewed: {
    label: 'Sedang Ditinjau',
    icon: <Eye className="w-3.5 h-3.5 shrink-0" />,
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800',
  },
  accepted: {
    label: 'Diterima',
    icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
  },
  rejected: {
    label: 'Ditolak',
    icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800',
  },
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  user,
  authReady,
  isAdmin,
  prefill,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('form');
  const [type, setType] = useState<SuggestionType>('new_term');
  const [term, setTerm] = useState('');
  const [definition, setDefinition] = useState('');
  const [rootGroup, setRootGroup] = useState('');
  const [notes, setNotes] = useState('');
  const [targetEntryId, setTargetEntryId] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPopupHelpVisible, setIsPopupHelpVisible] = useState(false);

  const [mySuggestions, setMySuggestions] = useState<VocabularySuggestion[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [adminSuggestions, setAdminSuggestions] = useState<VocabularySuggestion[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [adminNotesDraft, setAdminNotesDraft] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const termInputRef = useRef<HTMLInputElement>(null);

  // Sinkronkan nilai prefill saat modal dibuka dari kartu atau tombol cari kosong
  useEffect(() => {
    if (isOpen) {
      setActiveTab('form');
      setFormError(null);
      setIsPopupHelpVisible(false);
      if (prefill) {
        setType(prefill.type);
        setTerm(prefill.term || '');
        setDefinition(prefill.definition || '');
        setRootGroup(prefill.rootGroup || '');
        setTargetEntryId(prefill.targetEntryId || '');
        setNotes('');
      } else {
        setType('new_term');
        setTerm('');
        setDefinition('');
        setRootGroup('');
        setTargetEntryId('');
        setNotes('');
      }
    }
  }, [isOpen, prefill]);

  // Muat riwayat usulan pengguna saat tab 'history' dibuka
  useEffect(() => {
    if (!isOpen || activeTab !== 'history' || !authReady || !user) return;
    let active = true;
    setLoadingHistory(true);
    fetchMySuggestions(user.uid)
      .then((list) => {
        if (active) setMySuggestions(list);
      })
      .catch((err) => {
        console.error(err);
        if (active) onShowToast('Gagal memuat riwayat usulan.', 'warning');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, activeTab, authReady, user, onShowToast]);

  // Muat daftar tinjauan admin saat tab 'admin' dibuka
  useEffect(() => {
    if (!isOpen || activeTab !== 'admin' || !authReady || !user || !isAdmin) return;
    let active = true;
    setLoadingAdmin(true);
    fetchAllSuggestionsForAdmin()
      .then((list) => {
        if (active) {
          setAdminSuggestions(list);
          const draftMap: Record<string, string> = {};
          list.forEach((item) => {
            draftMap[item.id] = item.adminNote || '';
          });
          setAdminNotesDraft(draftMap);
        }
      })
      .catch((err) => {
        console.error(err);
        if (active) onShowToast('Gagal memuat daftar tinjauan admin.', 'warning');
      })
      .finally(() => {
        if (active) setLoadingAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, activeTab, authReady, user, isAdmin, onShowToast]);

  if (!isOpen) return null;

  const handleInsertIastChar = (char: string) => {
    const input = termInputRef.current;
    if (!input) {
      setTerm((prev) => (prev + char).slice(0, SUGGESTION_LIMITS.TERM_MAX));
      return;
    }
    const start = input.selectionStart ?? term.length;
    const end = input.selectionEnd ?? term.length;
    const nextVal = (term.substring(0, start) + char + term.substring(end)).slice(
      0,
      SUGGESTION_LIMITS.TERM_MAX
    );
    setTerm(nextVal);
    setTimeout(() => {
      input.focus();
      const nextPos = Math.min(start + char.length, nextVal.length);
      input.setSelectionRange(nextPos, nextPos);
    }, 10);
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setFormError(null);
    setIsPopupHelpVisible(false);
    try {
      await signInWithPopup(auth, googleProvider);
      onShowToast('Berhasil masuk dengan akun Google!', 'success');
    } catch (err: unknown) {
      console.error('Google Sign-In failed:', err);
      const authErr = err as { code?: string; message?: string };
      const code = authErr?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/unauthorized-domain') {
        setFormError(
          `Domain "${host}" belum terdaftar di Authorized Domains Firebase Authentication (${code}). Tambahkan domain ini di Firebase Console > Authentication > Settings > Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked') {
        setIsPopupHelpVisible(true);
        setFormError(
          `Jendela popup login Google diblokir oleh browser (${code}). Izinkan popup untuk situs ini atau buka aplikasi di tab browser penuh.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setIsPopupHelpVisible(true);
        setFormError(
          `Popup login Google ditutup sebelum selesai atau dibatasi oleh frame/browser (${code}). Coba lagi atau buka aplikasi di tab baru.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setFormError(
          `Metode login Google belum diaktifkan di Firebase Console > Authentication > Sign-in method (${code}).`
        );
      } else if (code === 'auth/network-request-failed') {
        setFormError(
          `Koneksi jaringan terganggu saat menghubungi layanan autentikasi Google (${code}). Periksa koneksi internet Anda lalu coba lagi.`
        );
      } else {
        setFormError(
          `Login Google gagal${code ? ` (${code})` : ''}. ${authErr?.message || 'Silakan coba lagi atau buka aplikasi di tab browser penuh.'}`
        );
        setIsPopupHelpVisible(true);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setMySuggestions([]);
      setAdminSuggestions([]);
      setActiveTab('form');
      onShowToast('Anda telah keluar dari sesi kontributor.', 'info');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError('Silakan masuk dengan Google terlebih dahulu untuk mengirim masukan.');
      return;
    }
    if (!user.emailVerified) {
      setFormError('Akun Google Anda belum terverifikasi email.');
      return;
    }

    const cleanTerm = term.trim();
    const cleanDef = definition.trim();

    if (cleanTerm.length < SUGGESTION_LIMITS.TERM_MIN) {
      setFormError('Istilah Sanskerta wajib diisi.');
      return;
    }
    if (cleanDef.length < SUGGESTION_LIMITS.DEF_MIN) {
      setFormError('Arti atau saran perbaikan minimal 3 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitVocabularySuggestion(user, {
        type,
        term: cleanTerm,
        definition: cleanDef,
        rootGroup: rootGroup.trim(),
        notes: notes.trim(),
        targetEntryId: type === 'correction' ? targetEntryId : '',
      });
      onShowToast('Terima kasih! Saran kosakata berhasil dikirim untuk ditinjau.', 'success');
      setTerm('');
      setDefinition('');
      setRootGroup('');
      setNotes('');
      setTargetEntryId('');
      setActiveTab('history');
    } catch (err) {
      console.error('Submit suggestion error:', err);
      setFormError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Gagal mengirim saran ke server. Silakan coba beberapa saat lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePending = async (id: string) => {
    try {
      await deleteSuggestion(id);
      setMySuggestions((prev) => prev.filter((s) => s.id !== id));
      setAdminSuggestions((prev) => prev.filter((s) => s.id !== id));
      onShowToast('Usulan berhasil dihapus.', 'info');
    } catch (err) {
      console.error('Delete suggestion error:', err);
      onShowToast('Gagal menghapus usulan.', 'warning');
    }
  };

  const handleAdminStatusUpdate = async (id: string, nextStatus: SuggestionStatus) => {
    setUpdatingId(id);
    try {
      const note = adminNotesDraft[id] || '';
      await reviewSuggestionAsAdmin(id, nextStatus, note);
      setAdminSuggestions((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: nextStatus, adminNote: note, updatedAtMs: Date.now() }
            : item
        )
      );
      onShowToast(`Status usulan diperbarui menjadi "${STATUS_META[nextStatus].label}".`, 'success');
    } catch (err) {
      console.error('Admin review error:', err);
      onShowToast('Gagal memperbarui status tinjauan.', 'warning');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-white dark:bg-[#0c241b] rounded-2xl shadow-2xl border border-emerald-100 dark:border-emerald-900/60 flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-emerald-900 text-white border-b border-emerald-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquarePlus className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-semibold leading-tight font-sanskrit truncate">
                Usulan & Perbaikan Kosakata
              </h3>
              <p className="text-xs text-emerald-200 truncate">
                Bantu sempurnakan Kamus Sanskerta–Indonesia PujaShanti
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-emerald-300 hover:text-white rounded-lg hover:bg-emerald-800/80 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Bilah Tab Navigasi & Info Akun */}
        <div className="px-4 sm:px-6 py-2.5 bg-stone-50 dark:bg-[#071913] border-b border-stone-200 dark:border-emerald-950 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 dark:bg-[#0c241b] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'form'
                  ? 'bg-white dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-emerald-700'
              }`}
            >
              Kirim Saran
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-white dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-emerald-700'
              }`}
            >
              Riwayat Saya
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-amber-400 text-emerald-950 shadow-xs'
                    : 'text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Tinjauan Admin</span>
              </button>
            )}
          </div>

          {user && (
            <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300 min-w-0">
              <span className="truncate max-w-[140px] font-medium">
                {user.displayName || 'Kontributor'}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 rounded border border-stone-200 dark:border-emerald-900 cursor-pointer"
                title="Keluar dari akun Google"
              >
                <LogOut className="w-3 h-3" />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>

        {/* Isi Modal (Scrollable) */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-stone-800 dark:text-stone-200 flex-1">
          {/* Jika belum login, tampilkan ajakan login Google yang jelas */}
          {!authReady ? (
            <div className="py-10 text-center text-xs text-stone-500">
              Memeriksa sesi autentikasi...
            </div>
          ) : !user ? (
            <div className="p-6 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                <LogIn className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="font-sanskrit text-base font-bold text-emerald-950 dark:text-emerald-100">
                  Masuk untuk Mengirim Saran Kosakata
                </h4>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  Gunakan akun Google Anda untuk mengusulkan kosakata Sanskerta baru, menyarankan perbaikan definisi, dan memantau status peninjauannya.
                </p>
              </div>
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-left space-y-2 max-w-md mx-auto">
                  <p className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-relaxed break-words">
                    {formError}
                  </p>
                  {isPopupHelpVisible && typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 underline hover:text-emerald-800"
                    >
                      Buka aplikasi di tab browser baru
                    </a>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl shadow-sm transition-all disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSigningIn ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
              </button>
            </div>
          ) : activeTab === 'form' ? (
            /* TAB 1: FORMULIR SARAN / TAMBAH KOSAKATA */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Pilihan Jenis Masukan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Jenis Masukan
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setType('new_term');
                      setTargetEntryId('');
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      type === 'new_term'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100 border-emerald-500 ring-1 ring-emerald-500'
                        : 'bg-stone-50 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-emerald-900'
                    }`}
                  >
                    <PlusCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Usul Kosakata Baru</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('correction')}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      type === 'correction'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 border-amber-500 ring-1 ring-amber-500'
                        : 'bg-stone-50 dark:bg-[#071913] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-emerald-900'
                    }`}
                  >
                    <PenLine className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Perbaikan Entri</span>
                  </button>
                </div>
              </div>

              {/* Input Istilah Sanskerta + Papan Diakritik Mini */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="feedback-term" className="font-semibold text-stone-700 dark:text-stone-300">
                    Istilah Sanskerta (IAST / Latin) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-stone-400 font-mono tabular-nums">
                    {term.length}/{SUGGESTION_LIMITS.TERM_MAX}
                  </span>
                </div>
                <input
                  id="feedback-term"
                  ref={termInputRef}
                  type="text"
                  required
                  maxLength={SUGGESTION_LIMITS.TERM_MAX}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Contoh: Śraddhā, Prāṇāyāma, Dharma..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#071913] text-stone-900 dark:text-stone-100 font-sanskrit text-base focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                {/* Bar Diakritik IAST Cepat */}
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  <span className="text-[11px] text-stone-500 dark:text-stone-400 mr-1">
                    Sisipkan IAST:
                  </span>
                  {IAST_KEYBOARD_CHARS.slice(0, 12).map((k) => (
                    <button
                      type="button"
                      key={k.char}
                      onClick={() => handleInsertIastChar(k.char)}
                      title={k.name}
                      className="w-7 h-7 flex items-center justify-center text-xs font-sanskrit font-bold rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 cursor-pointer"
                    >
                      {k.char}
                    </button>
                  ))}
                </div>
              </div>

              {/* Definisi / Saran Perbaikan */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="feedback-def" className="font-semibold text-stone-700 dark:text-stone-300">
                    {type === 'correction'
                      ? 'Saran Perbaikan Arti / Ejaan'
                      : 'Usulan Arti & Definisi Bahasa Indonesia'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-stone-400 font-mono tabular-nums">
                    {definition.length}/{SUGGESTION_LIMITS.DEF_MAX}
                  </span>
                </div>
                <textarea
                  id="feedback-def"
                  required
                  rows={3}
                  maxLength={SUGGESTION_LIMITS.DEF_MAX}
                  value={definition}
                  onChange={(e) => setDefinition(e.target.value)}
                  placeholder={
                    type === 'correction'
                      ? 'Tuliskan definisi atau ejaan IAST yang lebih tepat...'
                      : 'Tuliskan arti kata Sanskerta tersebut dalam Bahasa Indonesia yang jelas...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#071913] text-stone-900 dark:text-stone-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 resize-y"
                />
              </div>

              {/* Rumpun Akar Kata & Catatan Referensi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="feedback-root" className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Rumpun Akar Kata / Dhātu (Opsional)
                  </label>
                  <input
                    id="feedback-root"
                    type="text"
                    maxLength={SUGGESTION_LIMITS.ROOT_MAX}
                    value={rootGroup}
                    onChange={(e) => setRootGroup(e.target.value)}
                    placeholder="Contoh: Dhṛ, Bhū, Kṛ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#071913] text-stone-900 dark:text-stone-100 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="feedback-notes" className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Sumber / Catatan Tambahan (Opsional)
                  </label>
                  <input
                    id="feedback-notes"
                    type="text"
                    maxLength={SUGGESTION_LIMITS.NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Bhagawad Gita II.47 atau Kamus Zoetmulder"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#071913] text-stone-900 dark:text-stone-100 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Mengirim...' : 'Kirim Masukan'}</span>
                </button>
              </div>
            </form>
          ) : activeTab === 'history' ? (
            /* TAB 2: RIWAYAT USULAN PENGGUNA */
            <div className="space-y-3">
              {loadingHistory ? (
                <div className="py-10 text-center text-xs text-stone-500">
                  Memuat riwayat usulan Anda...
                </div>
              ) : mySuggestions.length === 0 ? (
                <div className="py-10 text-center space-y-2 text-stone-500 dark:text-stone-400">
                  <p className="text-sm font-medium">Belum ada usulan yang dikirim.</p>
                  <p className="text-xs">
                    Gunakan tab <strong>Kirim Saran</strong> untuk mengusulkan kosakata baru atau perbaikan entri.
                  </p>
                </div>
              ) : (
                mySuggestions.map((item) => {
                  const statusMeta = STATUS_META[item.status];
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-stone-200 dark:border-emerald-900/60 bg-stone-50/70 dark:bg-[#071913]/80 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {item.type === 'correction' ? 'Perbaikan Entri' : 'Kosakata Baru'}
                          </span>
                          <span className="text-stone-300 dark:text-emerald-800">·</span>
                          <span className="text-[11px] text-stone-500">
                            {new Date(item.createdAtMs).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.icon}
                            <span>{statusMeta.label}</span>
                          </span>
                          {item.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleDeletePending(item.id)}
                              className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                              title="Batalkan & hapus usulan"
                              aria-label="Hapus usulan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-stone-800 dark:text-stone-200 leading-relaxed break-words">
                        <strong className="font-sanskrit text-base text-emerald-950 dark:text-emerald-100">
                          {item.term}
                        </strong>{' '}
                        — {item.definition}
                      </p>

                      {(item.rootGroup || item.notes) && (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {item.rootGroup && <span>Rumpun: {item.rootGroup}</span>}
                          {item.rootGroup && item.notes && <span> · </span>}
                          {item.notes && <span>Catatan: {item.notes}</span>}
                        </p>
                      )}

                      {item.adminNote && (
                        <div className="p-2.5 rounded-lg bg-white dark:bg-[#0c241b] border border-emerald-100 dark:border-emerald-900 text-xs text-stone-700 dark:text-stone-300">
                          <strong className="text-emerald-800 dark:text-emerald-300">Catatan Tim PujaShanti:</strong>{' '}
                          {item.adminNote}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            /* TAB 3: PANEL TINJAUAN ADMIN */
            <div className="space-y-3">
              {loadingAdmin ? (
                <div className="py-10 text-center text-xs text-stone-500">
                  Memuat daftar usulan komunitas...
                </div>
              ) : adminSuggestions.length === 0 ? (
                <div className="py-10 text-center text-sm text-stone-500">
                  Belum ada usulan masuk dari pengguna.
                </div>
              ) : (
                adminSuggestions.map((item) => {
                  const statusMeta = STATUS_META[item.status];
                  const isUpdating = updatingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-stone-200 dark:border-emerald-900/60 bg-stone-50/70 dark:bg-[#071913]/80 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-stone-500">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {item.type === 'correction' ? 'Perbaikan' : 'Baru'}
                          </span>{' '}
                          · oleh <strong>{item.authorDisplayName}</strong> ·{' '}
                          {new Date(item.createdAtMs).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.icon}
                          <span>{statusMeta.label}</span>
                        </span>
                      </div>

                      <p className="text-sm text-stone-800 dark:text-stone-200 leading-relaxed break-words">
                        <strong className="font-sanskrit text-base text-emerald-950 dark:text-emerald-100">
                          {item.term}
                        </strong>{' '}
                        — {item.definition}
                      </p>

                      {(item.rootGroup || item.notes || item.targetEntryId) && (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {item.targetEntryId && <span>ID Entri: {item.targetEntryId} · </span>}
                          {item.rootGroup && <span>Rumpun: {item.rootGroup} · </span>}
                          {item.notes && <span>Sumber: {item.notes}</span>}
                        </p>
                      )}

                      <div className="pt-2 border-t border-stone-200 dark:border-emerald-950 space-y-2">
                        <input
                          type="text"
                          maxLength={SUGGESTION_LIMITS.ADMIN_NOTE_MAX}
                          value={adminNotesDraft[item.id] ?? ''}
                          onChange={(e) =>
                            setAdminNotesDraft((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Catatan editorial (opsional)..."
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#0c241b] text-xs focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleAdminStatusUpdate(item.id, 'reviewed')}
                              className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200 cursor-pointer disabled:opacity-50"
                            >
                              Tandai Ditinjau
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleAdminStatusUpdate(item.id, 'accepted')}
                              className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
                            >
                              Terima
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleAdminStatusUpdate(item.id, 'rejected')}
                              className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200 cursor-pointer disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleDeletePending(item.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Hapus permanen"
                            aria-label="Hapus usulan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
