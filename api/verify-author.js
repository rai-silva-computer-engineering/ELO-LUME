const RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const RATE_LIMIT_MAX = 5;
const rateBucket = new Map();

const ALLOWED_DOC_TYPES = new Set([
  'diploma',
  'declaracao_matricula',
  'historico_escolar',
  'carteira_conselho',
]);

const DOC_TYPE_LABELS = {
  diploma: 'Diploma',
  declaracao_matricula: 'Declaração de matrícula',
  historico_escolar: 'Histórico escolar',
  carteira_conselho: 'Carteira de conselho profissional',
  outro_invalido: 'Documento não reconhecido como comprovante acadêmico/profissional',
};

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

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

function buildServiceHeaders(serviceKey, extra = {}) {
  const key = String(serviceKey || '').trim();
  if (key.startsWith('sb_secret_')) {
    return { apikey: key, ...extra };
  }
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    ...extra,
  };
}

async function fetchProfileAsService(supabaseUrl, serviceRoleKey, userId) {
  const url = `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*`;
  const resp = await fetch(url, {
    headers: buildServiceHeaders(serviceRoleKey, { Accept: 'application/json' }),
  });
  if (!resp.ok) {
    throw new Error(`Falha ao ler perfil no Supabase (HTTP ${resp.status}).`);
  }
  const rows = await resp.json();
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function updateProfileAsService(supabaseUrl, serviceRoleKey, userId, patch) {
  const url = `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`;
  const resp = await fetch(url, {
    method: 'PATCH',
    headers: buildServiceHeaders(serviceRoleKey, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    body: JSON.stringify(patch),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Falha ao salvar parecer no Supabase (HTTP ${resp.status}): ${errText.slice(0, 180)}`);
  }
  const rows = await resp.json().catch(() => []);
  return Array.isArray(rows) ? rows[0] || null : null;
}

function encodeStoragePath(path) {
  return String(path || '')
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function detectMimeType(filePath, headerContentType) {
  const cleanHeader = String(headerContentType || '').split(';')[0].trim().toLowerCase();
  if (['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(cleanHeader)) {
    return cleanHeader;
  }
  const ext = String(filePath || '').split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return '';
}

async function downloadAuthorDocument(supabaseUrl, serviceRoleKey, filePath) {
  const url = `${supabaseUrl}/storage/v1/object/author-documents/${encodeStoragePath(filePath)}`;
  const resp = await fetch(url, {
    headers: buildServiceHeaders(serviceRoleKey),
  });
  if (!resp.ok) {
    throw new Error(`Não foi possível baixar o comprovante do Storage (HTTP ${resp.status}).`);
  }
  const arrayBuffer = await resp.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new Error('O arquivo enviado está vazio.');
  }
  if (arrayBuffer.byteLength > MAX_FILE_BYTES) {
    throw new Error('O arquivo excede o limite máximo de 10 MB.');
  }
  const mimeType = detectMimeType(filePath, resp.headers.get('content-type'));
  if (!mimeType) {
    throw new Error('Formato de arquivo não suportado para leitura automática.');
  }
  return {
    mimeType,
    base64Data: Buffer.from(arrayBuffer).toString('base64'),
    sizeBytes: arrayBuffer.byteLength,
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiMultimodal(apiKey, payload) {
  const models = [
    process.env.GEMINI_VERIFY_MODEL,
    'gemini-2.5-flash',
    'gemini-2.0-flash',
  ].filter(Boolean);

  let lastStatus = 502;
  let lastData = {};

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok) {
        return { ok: true, model, data };
      }
      lastStatus = resp.status;
      lastData = data;
      const isTransient = resp.status === 503 || resp.status === 429 || resp.status === 500;
      if (!isTransient || attempt === 2) break;
      await sleep(attempt * 800);
    }
  }

  return { ok: false, status: lastStatus, data: lastData };
}

function parseJsonStrict(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function evaluateStrictRules(profile, rawReview) {
  const alertReasons = [];

  const fullName = String(profile.full_name || '').trim();
  const institution = String(profile.author_institution || '').trim();
  const course = String(profile.author_course || '').trim();
  const registry = String(profile.author_registry || '').trim();

  const hasRequiredProfileFields = Boolean(fullName && institution && (course || registry));
  if (!fullName) alertReasons.push('Nome completo ausente no cadastro do autor.');
  if (!institution) alertReasons.push('Instituição ausente no cadastro do autor.');
  if (!course && !registry) alertReasons.push('Curso ou registro profissional ausente no cadastro do autor.');

  if (!rawReview || typeof rawReview !== 'object') {
    alertReasons.push('A leitura automática não retornou um parecer estruturado válido.');
    return {
      canAutoApprove: false,
      normalizedReview: {
        doc_type: 'outro_invalido',
        doc_type_label: DOC_TYPE_LABELS.outro_invalido,
        confidence: 0,
        checks: {
          is_valid_academic_or_professional_doc: false,
          is_legible: false,
          name_matches: false,
          institution_matches: false,
          course_or_registry_matches: false,
          cpf_matches_if_present: null,
        },
        extracted: {
          name: null,
          institution: null,
          course_or_registry: null,
        },
        fraud_red_flags: [],
        alert_reasons: alertReasons,
        summary: 'Não foi possível validar automaticamente o documento; encaminhado para revisão manual.',
      },
    };
  }

  const docType = ALLOWED_DOC_TYPES.has(rawReview.doc_type) ? rawReview.doc_type : 'outro_invalido';
  const confidenceRaw = Number(rawReview.confidence);
  const confidence = Number.isFinite(confidenceRaw) ? Math.max(0, Math.min(100, Math.round(confidenceRaw))) : 0;

  const isValidDoc = rawReview.is_valid_academic_or_professional_doc === true;
  const isLegible = rawReview.is_legible === true;
  const nameMatches = rawReview.name_matches === true;
  const institutionMatches = rawReview.institution_matches === true;
  const courseOrRegistryMatches = rawReview.course_or_registry_matches === true;
  const cpfMatchesIfPresent =
    rawReview.cpf_matches_if_present === true
      ? true
      : rawReview.cpf_matches_if_present === false
      ? false
      : null;

  const fraudFlags = Array.isArray(rawReview.fraud_red_flags)
    ? rawReview.fraud_red_flags.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 6)
    : [];

  const modelAlerts = Array.isArray(rawReview.alert_reasons)
    ? rawReview.alert_reasons.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 8)
    : [];

  if (!ALLOWED_DOC_TYPES.has(docType) || !isValidDoc) {
    alertReasons.push('Documento não comprovado como diploma, declaração de matrícula, histórico escolar ou carteira de conselho.');
  }
  if (!isLegible) {
    alertReasons.push('Documento borrado, cortado ou com legibilidade insuficiente.');
  }
  if (!nameMatches) {
    alertReasons.push('Nome completo do documento não bate explicitamente com o cadastro.');
  }
  if (!institutionMatches) {
    alertReasons.push('Instituição do documento não bate explicitamente com o cadastro.');
  }
  if (!courseOrRegistryMatches) {
    alertReasons.push('Curso ou registro profissional não bate explicitamente com o cadastro.');
  }
  if (cpfMatchesIfPresent === false) {
    alertReasons.push('CPF presente no documento diverge do CPF informado no cadastro.');
  }
  if (fraudFlags.length > 0) {
    alertReasons.push(`Sinais de alerta no arquivo: ${fraudFlags.join('; ')}.`);
  }
  if (confidence < 90) {
    alertReasons.push(`Confiança da leitura (${confidence}%) abaixo do mínimo exigido (90%).`);
  }

  for (const extra of modelAlerts) {
    if (!alertReasons.includes(extra)) {
      alertReasons.push(extra);
    }
  }

  // Trava rígida no servidor: só aprova automaticamente se TODOS os critérios forem 100% atendidos
  const canAutoApprove =
    hasRequiredProfileFields &&
    ALLOWED_DOC_TYPES.has(docType) &&
    isValidDoc &&
    isLegible &&
    nameMatches &&
    institutionMatches &&
    courseOrRegistryMatches &&
    cpfMatchesIfPresent !== false &&
    fraudFlags.length === 0 &&
    confidence >= 90;

  const summary =
    typeof rawReview.summary === 'string' && rawReview.summary.trim()
      ? rawReview.summary.trim().slice(0, 500)
      : canAutoApprove
      ? 'Documento acadêmico/profissional legível e compatível com nome, instituição e curso/registro do cadastro.'
      : alertReasons[0] || 'Documento encaminhado para revisão humana.';

  return {
    canAutoApprove,
    normalizedReview: {
      doc_type: docType,
      doc_type_label: DOC_TYPE_LABELS[docType] || DOC_TYPE_LABELS.outro_invalido,
      confidence,
      checks: {
        is_valid_academic_or_professional_doc: isValidDoc,
        is_legible: isLegible,
        name_matches: nameMatches,
        institution_matches: institutionMatches,
        course_or_registry_matches: courseOrRegistryMatches,
        cpf_matches_if_present: cpfMatchesIfPresent,
      },
      extracted: {
        name: rawReview.extracted_name ? String(rawReview.extracted_name).slice(0, 160) : null,
        institution: rawReview.extracted_institution ? String(rawReview.extracted_institution).slice(0, 180) : null,
        course_or_registry: rawReview.extracted_course_or_registry
          ? String(rawReview.extracted_course_or_registry).slice(0, 180)
          : null,
      },
      fraud_red_flags: fraudFlags,
      alert_reasons: canAutoApprove ? [] : alertReasons,
      summary,
    },
  };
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
      return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    }

    if (!checkRateLimit(user.id)) {
      return res.status(429).json({
        error: 'Muitas tentativas de verificação em sequência. Aguarde alguns minutos.',
      });
    }

    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY;

    if (!supabaseUrl || !serviceRoleKey || !geminiApiKey) {
      return res.status(200).json({
        status: 'pending_review',
        autoApproved: false,
        message: 'Seu comprovante foi recebido e encaminhado para revisão da equipe EloLume.',
      });
    }

    const profile = await fetchProfileAsService(supabaseUrl, serviceRoleKey, user.id);
    if (!profile) {
      return res.status(404).json({ error: 'Perfil não encontrado.' });
    }

    if (profile.author_verification_status === 'verified') {
      return res.status(200).json({
        status: 'verified',
        autoApproved: false,
        message: 'Seu perfil de autor já está verificado.',
      });
    }

    const docPath = String(profile.author_document_url || '').trim();
    if (!docPath || !docPath.startsWith(`${user.id}/`)) {
      return res.status(400).json({ error: 'Nenhum comprovante válido encontrado para este perfil.' });
    }

    const now = new Date().toISOString();

    let filePayload;
    try {
      filePayload = await downloadAuthorDocument(supabaseUrl, serviceRoleKey, docPath);
    } catch (downloadErr) {
      const fallbackReview = {
        decision: 'needs_review',
        auto_approved: false,
        doc_type: 'outro_invalido',
        doc_type_label: DOC_TYPE_LABELS.outro_invalido,
        confidence: 0,
        alert_reasons: [downloadErr.message || 'Falha ao ler arquivo no Storage.'],
        summary: 'Não foi possível abrir o arquivo automaticamente; encaminhado para revisão manual.',
        document_path: docPath,
        reviewed_at: now,
      };
      await updateProfileAsService(supabaseUrl, serviceRoleKey, user.id, {
        author_verification_status: 'pending_review',
        author_ai_review: fallbackReview,
      });
      return res.status(200).json({
        status: 'pending_review',
        autoApproved: false,
        message: 'Seu comprovante foi recebido e encaminhado para revisão da equipe EloLume.',
      });
    }

    const maskedCpf = profile.author_cpf
      ? String(profile.author_cpf).replace(/\D/g, '')
      : 'não informado';

    const promptText = `Você é o auditor rigoroso de verificação de autores da plataforma educacional EloLume.
Analise o documento anexado e compare com os dados informados pelo usuário no cadastro abaixo.

DADOS DO CADASTRO DO AUTOR:
- Nome completo: ${profile.full_name || '(não informado)'}
- CPF (somente dígitos): ${maskedCpf}
- Área de atuação: ${profile.author_area || '(não informada)'}
- Situação: ${profile.author_study_status || '(não informada)'}
- Titulação/Formação: ${profile.author_qualification || '(não informada)'}
- Curso: ${profile.author_course || '(não informado)'}
- Instituição: ${profile.author_institution || '(não informada)'}
- Registro profissional: ${profile.author_registry || '(não informado)'}

REGRAS RIGOROSAS DE AUDITORIA:
1. Aceite como documento válido APENAS: diploma, declaração de matrícula/vínculo acadêmico, histórico escolar oficial ou carteira de conselho profissional (ex: CREA, CRM, OAB, CRP, CRN, COREN, CRC, CAU). Qualquer outro PDF/imagem (boleto, nota fiscal, currículo feito no Word, print genérico, livro, meme, documento em branco, RG/CNH sozinho) deve receber doc_type = "outro_invalido" e is_valid_academic_or_professional_doc = false.
2. Só marque name_matches = true se o nome completo no documento corresponder claramente ao nome do cadastro (pequenas diferenças de acentuação são aceitáveis; nomes diferentes ou apenas primeiro nome = false).
3. Só marque institution_matches = true se a instituição/conselho no documento corresponder explicitamente à instituição do cadastro (sigla oficial equivalente, ex: USP / Universidade de São Paulo, é aceitável).
4. Só marque course_or_registry_matches = true se o curso OU o número/sigla de registro profissional no documento corresponder explicitamente ao cadastro.
5. Se o CPF aparecer no documento e for diferente do cadastro, marque cpf_matches_if_present = false. Se não houver CPF no documento, marque null.
6. Se a imagem estiver borrada, cortada, ilegível ou com sinais de adulteração/edição suspeita, marque is_legible = false e/ou descreva em fraud_red_flags e dê confiança baixa (< 60).
7. Seja conservador na nota confidence (0 a 100): só dê >= 90 quando tiver certeza absoluta de todos os itens acima.

Responda EXCLUSIVAMENTE com um JSON válido no seguinte formato:
{
  "doc_type": "diploma" | "declaracao_matricula" | "historico_escolar" | "carteira_conselho" | "outro_invalido",
  "is_valid_academic_or_professional_doc": true | false,
  "is_legible": true | false,
  "name_matches": true | false,
  "institution_matches": true | false,
  "course_or_registry_matches": true | false,
  "cpf_matches_if_present": true | false | null,
  "confidence": 0,
  "extracted_name": "string ou null",
  "extracted_institution": "string ou null",
  "extracted_course_or_registry": "string ou null",
  "fraud_red_flags": [],
  "alert_reasons": [],
  "summary": "Resumo curto em português (1 a 2 frases) para o revisor humano."
}`;

    const geminiResult = await callGeminiMultimodal(geminiApiKey, {
      contents: [
        {
          role: 'user',
          parts: [
            { text: promptText },
            {
              inline_data: {
                mime_type: filePayload.mimeType,
                data: filePayload.base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    });

    if (!geminiResult.ok) {
      const fallbackReview = {
        decision: 'needs_review',
        auto_approved: false,
        doc_type: 'outro_invalido',
        doc_type_label: DOC_TYPE_LABELS.outro_invalido,
        confidence: 0,
        alert_reasons: [`Serviço de leitura automática indisponível no momento (HTTP ${geminiResult.status}).`],
        summary: 'A verificação automática não pôde ser concluída agora; encaminhado para revisão manual.',
        document_path: docPath,
        reviewed_at: now,
      };
      await updateProfileAsService(supabaseUrl, serviceRoleKey, user.id, {
        author_verification_status: 'pending_review',
        author_ai_review: fallbackReview,
      });
      return res.status(200).json({
        status: 'pending_review',
        autoApproved: false,
        message: 'Seu comprovante foi recebido e encaminhado para revisão da equipe EloLume.',
      });
    }

    const rawText = geminiResult.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = parseJsonStrict(rawText);
    const { canAutoApprove, normalizedReview } = evaluateStrictRules(profile, parsed);

    const finalAiReview = {
      ...normalizedReview,
      decision: canAutoApprove ? 'auto_approved' : 'needs_review',
      auto_approved: canAutoApprove,
      model: geminiResult.model,
      document_path: docPath,
      reviewed_at: now,
    };

    const nextStatus = canAutoApprove ? 'verified' : 'pending_review';
    const patch = {
      author_verification_status: nextStatus,
      author_ai_review: finalAiReview,
      ...(canAutoApprove
        ? {
            author_rejection_reason: null,
            author_reviewed_at: now,
          }
        : {}),
    };

    await updateProfileAsService(supabaseUrl, serviceRoleKey, user.id, patch);

    return res.status(200).json({
      status: nextStatus,
      autoApproved: canAutoApprove,
      message: canAutoApprove
        ? 'Comprovante validado automaticamente! Seu selo Autor • Verificado já está ativo.'
        : 'Seu comprovante foi recebido e encaminhado para revisão da equipe EloLume.',
    });
  } catch (err) {
    return res.status(200).json({
      status: 'pending_review',
      autoApproved: false,
      message: 'Seu comprovante foi recebido e encaminhado para revisão da equipe EloLume.',
      detail: err?.message || 'Erro interno na verificação automática.',
    });
  }
}
