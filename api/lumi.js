const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;
const rateBucket = new Map();

function checkRateLimit(userId) {
  const now = Date.now();
  const entry = rateBucket.get(userId) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  entry.count += 1;
  rateBucket.set(userId, entry);
  return entry.count <= RATE_LIMIT_MAX;
}

async function verifySupabaseJwt(token) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;

  const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseAnonKey,
    },
  });
  if (!resp.ok) return null;
  return resp.json();
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Método não permitido.' });
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      return res.status(401).json({ error: 'Token de autenticação ausente.' });
    }

    const user = await verifySupabaseJwt(token);
    if (!user?.id) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
    }

    if (!checkRateLimit(user.id)) {
      return res.status(429).json({ error: 'Limite de requisições excedido. Tente novamente em 1 minuto.' });
    }

    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { message, context = {}, history = [] } = rawBody;
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'Mensagem inválida ou acima do limite permitido.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(502).json({ error: 'GEMINI_API_KEY não configurada na Vercel.' });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-6).map((item) => ({
          role: item.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(item.text || '').slice(0, 1000) }],
        }))
      : [];

    const systemInstruction =
      'Você é a LumeAI, assistente educacional do ecossistema EloLume. Responda em português do Brasil de forma clara, didática e objetiva.';

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [
            ...safeHistory,
            {
              role: 'user',
              parts: [{ text: `[Contexto: ${String(context.world || 'universo')}] ${message.trim()}` }],
            },
          ],
        }),
      }
    );

    const data = await geminiResp.json().catch(() => ({}));
    if (!geminiResp.ok) {
      const apiErr = data?.error?.message || `HTTP ${geminiResp.status}`;
      return res.status(502).json({ error: `Erro do Gemini: ${apiErr}` });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Não consegui gerar uma resposta agora.';
    const tokens = data?.usageMetadata?.totalTokenCount || 0;

    return res.status(200).json({ reply, usage: { tokens } });
  } catch (err) {
    return res.status(500).json({ error: `Erro interno em /api/lumi: ${err?.message || 'desconhecido'}` });
  }
}
