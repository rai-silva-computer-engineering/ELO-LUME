import { getSession } from './auth.js';

export async function askLumi({ message, context = {}, history = [] }) {
  const session = await getSession();
  if (!session?.access_token) {
    throw new Error('Faça login para conversar com a LumiAI.');
  }

  const response = await fetch('/api/lumi', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ message, context, history }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || `Erro ao consultar a LumiAI (HTTP ${response.status}).`);
  }

  return payload;
}
