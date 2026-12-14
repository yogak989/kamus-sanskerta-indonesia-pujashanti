import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Baca konfigurasi publik Firebase dari firebase-applet-config.json
interface FirebasePublicConfig {
  apiKey?: string;
  projectId?: string;
  oAuthClientId?: string;
}

let firebaseConfig: FirebasePublicConfig = {};
try {
  const rawConfig = fs.readFileSync(
    path.resolve(__dirname, 'firebase-applet-config.json'),
    'utf-8'
  );
  firebaseConfig = JSON.parse(rawConfig) as FirebasePublicConfig;
} catch (err) {
  console.warn('Tidak dapat membaca firebase-applet-config.json:', err);
}

interface ChatRequestBody {
  message?: string;
  prompt?: string;
  question?: string;
  mode?: 'auto' | 'lookup' | 'translate';
  selectedEntry?: {
    termsRaw?: string;
    definition?: string;
    part?: number;
  } | null;
}

/**
 * Verifikasi token Bearer (Firebase ID Token atau Google OIDC ID Token).
 * Memastikan hanya pengguna yang sudah Login dengan Google yang dapat memakai kuota AI.
 */
async function verifyGoogleBearerToken(
  authHeader: string | undefined,
  config: FirebasePublicConfig
): Promise<{ valid: boolean; email?: string; sub?: string; error?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      valid: false,
      error: 'Silakan Login dengan Google terlebih dahulu untuk menggunakan Chatbot.',
    };
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    return { valid: false, error: 'Token login tidak valid atau kosong.' };
  }

  // 1. Verifikasi Firebase Auth ID Token via Firebase Identity Toolkit accounts:lookup
  if (config.apiKey) {
    try {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
        }
      );

      if (lookupRes.ok) {
        const lookupData = (await lookupRes.json()) as {
          users?: Array<{
            localId?: string;
            email?: string;
            emailVerified?: boolean;
            disabled?: boolean;
          }>;
        };
        const user = lookupData.users?.[0];
        if (user && !user.disabled && user.localId) {
          return {
            valid: true,
            email: user.email,
            sub: user.localId,
          };
        }
      }
    } catch {
      // Lanjut ke pengecekan OIDC Google jika perlu
    }
  }

  // 2. Fallback verifikasi Google OIDC ID Token via Google tokeninfo endpoint
  try {
    const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`;
    const res = await fetch(verifyUrl);
    if (!res.ok) {
      return {
        valid: false,
        error: 'Sesi login Google tidak valid atau sudah kedaluwarsa. Silakan login ulang.',
      };
    }

    const info = (await res.json()) as {
      aud?: string;
      azp?: string;
      email?: string;
      sub?: string;
      exp?: string;
    };

    if (
      config.oAuthClientId &&
      info.aud !== config.oAuthClientId &&
      info.azp !== config.oAuthClientId
    ) {
      return { valid: false, error: 'Client ID token tidak sesuai dengan aplikasi.' };
    }

    return { valid: true, email: info.email, sub: info.sub };
  } catch {
    return { valid: false, error: 'Gagal memverifikasi sesi login Google.' };
  }
}

/**
 * Bangun instruksi khusus kamus + terjemahan kalimat pendek Sanskerta + nuansa Hindu Bali.
 */
function buildKamusChatPrompt(body: ChatRequestBody, promptText: string): {
  systemInstruction: string;
  userPrompt: string;
  resolvedMode: 'lookup' | 'translate';
} {
  const isTranslateMode =
    body.mode === 'translate' ||
    /^(terjemahkan|translate|arti kalimat|makna kalimat)\s*:/i.test(promptText);

  const safeTerms = body.selectedEntry?.termsRaw
    ? String(body.selectedEntry.termsRaw).replace(/\s+/g, ' ').trim().slice(0, 140)
    : '';
  const safeDef = body.selectedEntry?.definition
    ? String(body.selectedEntry.definition).replace(/\s+/g, ' ').trim().slice(0, 500)
    : '';

  const entryContext = safeTerms
    ? `Konteks entri kamus terpilih: ${safeTerms}${safeDef ? ` — ${safeDef}` : ''}\n`
    : '';

  const basePersona =
    'Anda adalah asisten kamus Sanskerta–Indonesia PujaShanti Semara Media yang ramah, santun, dan berwawasan budaya Hindu Bali. ' +
    "Gunakan sapaan hangat yang wajar (seperti 'Om Swastyastu' atau 'Rahajeng') bila sesuai, jaga netralitas, dan kaitkan nilai Dharma / tradisi Hindu Bali secara relevan tanpa menggurui. " +
    'Format jawaban dengan ringkas, terstruktur, dan mudah dibaca pada layar ponsel (gunakan poin atau paragraf pendek).';

  const translationGuide = isTranslateMode
    ? 'Fokus utama kali ini adalah MENERJEMAHKAN KALIMAT PENDEK BAHASA SANSKERTA (baik aksara Latin/IAST maupun Devanagari) ke Bahasa Indonesia. ' +
      'Sajikan secara rapi:\n' +
      '1. Teks / Transliterasi IAST yang dirapikan\n' +
      '2. Terjemahan Bahasa Indonesia yang alami dan akurat\n' +
      '3. Uraian singkat kata kunci atau akar kata (dhātu/sandhi) agar mudah dipahami\n' +
      '4. Catatan konteks budaya/Dharma Bali jika relevan.'
    : 'Jawab pertanyaan seputar kosakata, pelafalan, atau frasa Sanskerta dengan jelas, ringkas, dan akurat ' +
      '(sertakan transliterasi IAST, akar kata/sandhi bila ada, makna utama, serta kaitan konteks Hindu Bali jika selaras).';

  return {
    systemInstruction: `${basePersona}\n\n${translationGuide}`,
    userPrompt: `${entryContext}Input pengguna: ${promptText}`,
    resolvedMode: isTranslateMode ? 'translate' : 'lookup',
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '32kb' }));

  // Inisialisasi GoogleGenAI hanya di sisi server (GEMINI_API_KEY tidak pernah dikirim ke browser)
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return null;
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // Endpoint Chatbot Kamus Sanskerta PujaShanti (terlindungi Google/Firebase Bearer Token)
  app.post('/api/chat', async (req: Request, res: Response) => {
    const authResult = await verifyGoogleBearerToken(
      req.headers.authorization,
      firebaseConfig
    );

    if (!authResult.valid) {
      res.status(401).json({
        error: authResult.error || 'Sesi login Google tidak valid. Silakan login ulang.',
      });
      return;
    }

    const body = (req.body || {}) as ChatRequestBody;
    const rawText = body.message ?? body.prompt ?? body.question ?? '';
    const promptText = typeof rawText === 'string' ? rawText.trim() : '';

    if (!promptText) {
      res.status(400).json({ error: 'Pesan atau kalimat Sanskerta tidak boleh kosong.' });
      return;
    }

    if (promptText.length > 800) {
      res.status(400).json({
        error: 'Panjang teks maksimal 800 karakter per pertanyaan.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan AI belum dikonfigurasi pada server (GEMINI_API_KEY belum tersedia).',
      });
      return;
    }

    const { systemInstruction, userPrompt, resolvedMode } = buildKamusChatPrompt(
      body,
      promptText
    );

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
        },
      });

      const replyText = (response.text || '').trim();
      if (!replyText) {
        res.status(502).json({
          error: 'Asisten tidak menghasilkan jawaban. Silakan coba rumuskan ulang pertanyaan Anda.',
        });
        return;
      }

      res.json({
        reply: replyText,
        mode: resolvedMode,
      });
    } catch (err: unknown) {
      console.error('Gemini /api/chat error:', err);
      const status = (err as { status?: number })?.status;
      if (status === 429) {
        res.status(429).json({
          error: 'Kuota AI sedang sibuk. Silakan tunggu beberapa saat lalu coba lagi.',
        });
        return;
      }
      if (status === 400 || status === 403) {
        res.status(502).json({
          error: 'Permintaan ke layanan AI ditolak. Periksa konfigurasi kunci API server.',
        });
        return;
      }
      res.status(500).json({
        error: 'Terjadi gangguan saat memproses jawaban AI. Silakan coba kembali.',
      });
    }
  });

  // Integrasi Vite middleware saat development, atau file statis dist/ saat production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Kamus Sanskerta PujaShanti server berjalan di http://0.0.0.0:${port}`);
  });
}

startServer();
