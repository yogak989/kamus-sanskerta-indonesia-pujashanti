import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';

export type SuggestionType = 'new_term' | 'correction';
export type SuggestionStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';

/**
 * Batas validasi yang disinkronkan persis dengan firebase-blueprint.json & firestore.rules.
 */
export const SUGGESTION_LIMITS = {
  TERM_MIN: 1,
  TERM_MAX: 120,
  DEF_MIN: 3,
  DEF_MAX: 1000,
  ROOT_MAX: 80,
  NOTES_MAX: 600,
  TARGET_ID_MAX: 64,
  DISPLAY_NAME_MAX: 100,
  ADMIN_NOTE_MAX: 500,
} as const;

export interface VocabularySuggestion {
  id: string;
  type: SuggestionType;
  term: string;
  definition: string;
  rootGroup: string;
  notes: string;
  targetEntryId: string;
  authorId: string;
  authorDisplayName: string;
  status: SuggestionStatus;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SubmitSuggestionInput {
  type: SuggestionType;
  term: string;
  definition: string;
  rootGroup?: string;
  notes?: string;
  targetEntryId?: string;
}

const COLLECTION_NAME = 'suggestions';

function generateSafeDocId(): string {
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `sug_${Date.now()}_${randomPart}`;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  return Date.now();
}

function mapSnapshotDoc(id: string, data: Record<string, unknown>): VocabularySuggestion {
  return {
    id,
    type: data.type === 'correction' ? 'correction' : 'new_term',
    term: String(data.term || ''),
    definition: String(data.definition || ''),
    rootGroup: String(data.rootGroup || ''),
    notes: String(data.notes || ''),
    targetEntryId: String(data.targetEntryId || ''),
    authorId: String(data.authorId || ''),
    authorDisplayName: String(data.authorDisplayName || 'Kontributor'),
    status: (['pending', 'reviewed', 'accepted', 'rejected'].includes(String(data.status))
      ? data.status
      : 'pending') as SuggestionStatus,
    adminNote: String(data.adminNote || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

/**
 * Memeriksa apakah pengguna yang masuk adalah admin PujaShanti.
 */
export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === 'yogak989@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Mengirim usulan kosakata baru atau perbaikan entri ke Firestore.
 */
export async function submitVocabularySuggestion(
  user: User,
  input: SubmitSuggestionInput
): Promise<string> {
  const cleanTerm = input.term.trim().slice(0, SUGGESTION_LIMITS.TERM_MAX);
  const cleanDef = input.definition.trim().slice(0, SUGGESTION_LIMITS.DEF_MAX);
  const cleanRoot = (input.rootGroup || '').trim().slice(0, SUGGESTION_LIMITS.ROOT_MAX);
  const cleanNotes = (input.notes || '').trim().slice(0, SUGGESTION_LIMITS.NOTES_MAX);
  const cleanTargetId = (input.targetEntryId || '').trim().slice(0, SUGGESTION_LIMITS.TARGET_ID_MAX);
  const displayName = (user.displayName || 'Kontributor PujaShanti')
    .trim()
    .slice(0, SUGGESTION_LIMITS.DISPLAY_NAME_MAX) || 'Kontributor PujaShanti';

  if (cleanTerm.length < SUGGESTION_LIMITS.TERM_MIN) {
    throw new Error('Istilah Sanskerta wajib diisi.');
  }
  if (cleanDef.length < SUGGESTION_LIMITS.DEF_MIN) {
    throw new Error('Definisi atau detail perbaikan minimal 3 karakter.');
  }

  const docId = generateSafeDocId();
  const docPath = `${COLLECTION_NAME}/${docId}`;

  try {
    await setDoc(doc(db, COLLECTION_NAME, docId), {
      type: input.type,
      term: cleanTerm,
      definition: cleanDef,
      rootGroup: cleanRoot,
      notes: cleanNotes,
      targetEntryId: cleanTargetId,
      authorId: user.uid,
      authorDisplayName: displayName,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * Mengambil daftar usulan milik pengguna yang sedang login (aman sesuai aturan list).
 */
export async function fetchMySuggestions(uid: string): Promise<VocabularySuggestion[]> {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('authorId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapSnapshotDoc(d.id, d.data()));
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

/**
 * Mengambil seluruh usulan komunitas untuk panel tinjauan admin.
 */
export async function fetchAllSuggestionsForAdmin(): Promise<VocabularySuggestion[]> {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapSnapshotDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

/**
 * Memperbarui status tinjauan dan catatan admin pada usulan kosakata.
 */
export async function reviewSuggestionAsAdmin(
  suggestionId: string,
  status: SuggestionStatus,
  adminNote: string
): Promise<void> {
  const cleanNote = adminNote.trim().slice(0, SUGGESTION_LIMITS.ADMIN_NOTE_MAX);
  const docPath = `${COLLECTION_NAME}/${suggestionId}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, suggestionId), {
      status,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Menghapus usulan yang masih berstatus 'pending' milik pengguna sendiri (atau oleh admin).
 */
export async function deleteSuggestion(suggestionId: string): Promise<void> {
  const docPath = `${COLLECTION_NAME}/${suggestionId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, suggestionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
