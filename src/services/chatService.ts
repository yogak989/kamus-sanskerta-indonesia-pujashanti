import type { User } from 'firebase/auth';

export type ChatMode = 'lookup' | 'translate';

export interface ChatSelectedEntry {
  termsRaw: string;
  definition: string;
  part: number;
}

export interface ChatRequestPayload {
  message: string;
  mode: ChatMode;
  selectedEntry: ChatSelectedEntry | null;
}

export interface ChatResponsePayload {
  reply: string;
  mode: ChatMode;
}

// Daftar karakter diakritik IAST untuk bilah sisip cepat pada input chatbot
export const CHAT_DIACRITIC_CHARS = [
  'ā',
  'ī',
  'ū',
  'ṛ',
  'ṝ',
  'ḷ',
  'ṃ',
  'ḥ',
  'ś',
  'ṣ',
  'ṇ',
  'ṭ',
  'ḍ',
  'ñ',
] as const;

/**
 * Error khusus saat sesi autentikasi ditolak (HTTP 401) atau token kedaluwarsa.
 */
export class ChatAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'ChatAuthError';
    this.status = status;
  }
}

/**
 * Mengirim pesan/kalimat Sanskerta ke POST /api/chat dengan menyertakan
 * ID Token Firebase/Google pada header Authorization: Bearer <token>.
 */
export async function sendChatMessage(
  user: User,
  payload: ChatRequestPayload
): Promise<ChatResponsePayload> {
  let token = await user.getIdToken();

  const executeRequest = async (bearerToken: string) => {
    return fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify(payload),
    });
  };

  let res = await executeRequest(token);

  // Jika server mengembalikan 401 (mis. token kedaluwarsa), coba segarkan token sekali
  if (res.status === 401) {
    try {
      token = await user.getIdToken(true);
      res = await executeRequest(token);
    } catch {
      throw new ChatAuthError(
        'Sesi login Google Anda telah kedaluwarsa. Silakan login ulang dengan Google.',
        401
      );
    }
  }

  const data = (await res.json().catch(() => ({}))) as {
    reply?: string;
    mode?: ChatMode;
    error?: string;
  };

  if (res.status === 401) {
    throw new ChatAuthError(
      data.error || 'Sesi login Google tidak valid atau kedaluwarsa. Silakan login ulang.',
      401
    );
  }

  if (!res.ok) {
    throw new Error(
      data.error || `Gagal menghubungi asisten AI (HTTP ${res.status}).`
    );
  }

  return {
    reply: data.reply || '',
    mode: data.mode || payload.mode,
  };
}
