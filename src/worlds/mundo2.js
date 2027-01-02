import { marked } from 'marked';
import { elolumeConfirm } from '../components/dialogModal.js';
import DOMPurify from 'dompurify';
import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';
import { getSession } from '../services/auth.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { mountTechLabs } from './techLabs.js';

const AREAS = ['Todos', 'Web', 'Sistemas', 'IA', 'Eletrônica / IoT', 'Algoritmos'];
const DIFFICULTIES = ['Iniciante', 'Intermediário', 'Avançado'];

const XRAY_QUICK_CHIPS = [
  'Explicar este código linha por linha',
  'O que quebra se eu alterar isso?',
  'Exemplo prático de uso',
];

// Exibição imediata (seed curado) para zero flash de "Carregando..." enquanto sincroniza em segundo plano
const INITIAL_CURATED_PROJECTS = [
  {
    id: 'seed-arquitetura-ecossistema-elolume',
    slug: 'arquitetura-ecossistema-elolume',
    title: 'Arquitetura do Ecossistema EloLume',
    summary:
      'Mapa real da plataforma EloLume: SPA modular em Vite + JavaScript, API serverless protegida na Vercel, PostgreSQL com RLS no Supabase e LumeAI via Gemini.',
    area: 'Sistemas',
    stack: ['JavaScript', 'Supabase', 'Vercel', 'LumeAI'],
    repo_url: 'https://github.com/rai-silva-computer-engineering/ELO-LUME',
    demo_url: 'https://elo-lume.vercel.app',
    author: { full_name: 'Raí da Cruz Silva' },
    architecture_blocks: [
      {
        id: 'frontend-spa',
        step: 1,
        title: 'Interface Web (Vite / JS)',
        subtitle: 'Frontend SPA no navegador • Client-side UI',
        icon: 'code',
        code_title: 'src/main.js — Roteador e Sessão',
        code_lang: 'JavaScript',
        code_snippet:
          "startRouter({\n  routes,\n  stage: document.getElementById('world-stage'),\n  services: { auth, db },\n});\n\nauth.getSession().then(syncUserSession);",
        what_it_does:
          'Renderiza os 5 Mundos da EloLume direto no navegador sem recarregar a página inteira e mantém o estado da sessão sincronizado.',
        why_it_exists:
          'Entrega navegação instantânea entre Biblioteca Viva, Estúdio do Autor e Laboratórios com custo mínimo de servidor.',
        what_breaks:
          'Sem essa camada de roteamento e estado, o usuário perderia a navegação fluida e cada tela precisaria recarregar todo o HTML do zero.',
        editorial_topic: 'Arquitetura de Sistemas Inteligentes',
      },
      {
        id: 'api-serverless',
        step: 2,
        title: 'API Serverless (api/lumi.js)',
        subtitle: 'Edge / Serverless Function (Vercel) • Gateway Seguro',
        icon: 'api',
        code_title: 'api/lumi.js — Trecho principal',
        code_lang: 'JavaScript',
        code_snippet:
          "export default async function handler(req, res) {\n  // 1. Validar JWT da sessão no Supabase\n  const user = await verifySupabaseJwt(token);\n  if (!user?.id) return res.status(401).json({ error: 'Não autorizado' });\n\n  // 2. Rate limiting por usuário\n  if (!checkRateLimit(user.id)) return res.status(429).json({ error: 'Limite excedido' });\n\n  // 3. Chamada segura ao Modelo IA\n  const result = await callGeminiWithRetry(apiKey, payload);\n  return res.status(200).json({ reply: result.reply });\n}",
        what_it_does:
          'Recebe a requisição do navegador, valida o token JWT no Supabase, aplica limite de requisições e consulta a IA com segurança.',
        why_it_exists:
          'Evita expor a chave secreta da IA no navegador do usuário e garante controle de uso e custos no servidor.',
        what_breaks:
          'A chave da IA vazaria no frontend e qualquer pessoa poderia disparar requisições ilimitadas usando a sua conta.',
        editorial_topic: 'Arquitetura de Sistemas Inteligentes',
      },
      {
        id: 'supabase-rls',
        step: 3,
        title: 'Banco & Segurança (Supabase RLS)',
        subtitle: 'PostgreSQL • Row Level Security • Auth',
        icon: 'database',
        code_title: 'PostgreSQL — Política de Segurança (RLS)',
        code_lang: 'SQL',
        code_snippet:
          'CREATE POLICY "Authors can update own tech projects"\n  ON public.tech_projects\n  FOR UPDATE TO authenticated\n  USING (auth.uid() = author_id)\n  WITH CHECK (auth.uid() = author_id);',
        what_it_does:
          'Armazena livros, páginas, perfis e projetos garantindo no próprio banco quem pode ler, criar ou editar cada linha.',
        why_it_exists:
          'Mesmo que alguém manipule o código no navegador, o PostgreSQL bloqueia qualquer acesso indevido antes de retornar dados.',
        what_breaks:
          'Rascunhos privados e dados de outros autores ficariam expostos ou poderiam ser alterados por terceiros.',
        editorial_topic: 'Banco de Dados e Segurança em Nuvem',
      },
      {
        id: 'modelo-lumeai',
        step: 4,
        title: 'Modelo IA (LumeAI)',
        subtitle: 'Processamento de LLM • Primeiros Princípios',
        icon: 'ai',
        code_title: 'api/lumi.js — Contexto Didático',
        code_lang: 'JavaScript',
        code_snippet:
          "const systemInstruction =\n  'Você é a LumeAI, assistente educacional do ecossistema EloLume.';\n\nconst payload = {\n  system_instruction: { parts: [{ text: systemInstruction }] },\n  contents: [...safeHistory, { role: 'user', parts: [{ text: prompt }] }],\n};",
        what_it_does:
          'Interpreta dúvidas sobre o projeto ou bloco selecionado e devolve explicações didáticas conectadas ao contexto real.',
        why_it_exists:
          'Transforma código estático em um tutor interativo capaz de explicar decisões de engenharia sob demanda.',
        what_breaks:
          'O Raio-X continuaria mostrando o diagrama fixo, mas perderia a capacidade de responder perguntas personalizadas do estudante.',
        editorial_topic: 'Fundamentos de Inteligência Artificial',
      },
    ],
  },
  {
    id: 'seed-simulador-portas-logicas',
    slug: 'simulador-portas-logicas',
    title: 'Simulador de Portas Lógicas',
    summary:
      'Laboratório interativo de circuitos digitais (AND, OR, XOR e NOT) com entradas clicáveis, propagação visual de sinal em tempo real e tabela-verdade viva.',
    area: 'Eletrônica / IoT',
    stack: ['JavaScript', 'Canvas', 'Álgebra Booleana'],
    repo_url: null,
    demo_url: '/tecnologia?tab=lab&lab=logic',
    author: { full_name: 'Raí da Cruz Silva' },
    architecture_blocks: [
      {
        id: 'entradas-binarias',
        step: 1,
        title: 'Entradas Binárias (A e B)',
        subtitle: 'Bits 0 / 1 clicáveis em tempo real',
        icon: 'chip',
        code_title: 'techLabs.js — Estado das Entradas',
        code_lang: 'JavaScript',
        code_snippet:
          "const state = { inputA: 1, inputB: 0, gate: 'XOR' };\n\nfunction toggleBit(key) {\n  state[key] = state[key] === 1 ? 0 : 1;\n  renderCircuit();\n}",
        what_it_does:
          'Representa sinais elétricos digitais (0 = desligado / 0V, 1 = ligado / 5V) que o estudante alterna com um clique.',
        why_it_exists:
          'Todo computador moderno reduz informações complexas a combinações de bits 0 e 1 antes de qualquer cálculo.',
        what_breaks:
          'Sem estados binários bem definidos, a porta lógica não tem sinal de entrada para avaliar e o circuito fica estático.',
        editorial_topic: 'Sistemas Digitais e Álgebra Booleana',
      },
      {
        id: 'nucleo-booleano',
        step: 2,
        title: 'Núcleo Booleano (AND / OR / XOR / NOT)',
        subtitle: 'Avaliação lógica pura da porta selecionada',
        icon: 'api',
        code_title: 'techLabs.js — Função de Avaliação',
        code_lang: 'JavaScript',
        code_snippet:
          "function evaluateGate(gate, a, b) {\n  if (gate === 'AND') return a & b;\n  if (gate === 'OR')  return a | b;\n  if (gate === 'XOR') return a ^ b;\n  if (gate === 'NOT') return a ? 0 : 1;\n  return 0;\n}",
        what_it_does:
          'Aplica a operação booleana escolhida sobre as entradas e calcula instantaneamente o bit de saída.',
        why_it_exists:
          'Isola a regra matemática da interface visual, permitindo testar e expandir novas portas sem reescrever o desenho.',
        what_breaks:
          'O diagrama continuaria desenhado na tela, mas o LED de saída nunca responderia corretamente às combinações de entrada.',
        editorial_topic: 'Sistemas Digitais e Álgebra Booleana',
      },
      {
        id: 'tabela-verdade',
        step: 3,
        title: 'Diagrama & Tabela-Verdade Viva',
        subtitle: 'Feedback visual dos fios energizados + linha ativa',
        icon: 'code',
        code_title: 'techLabs.js — Destaque da Linha Ativa',
        code_lang: 'JavaScript',
        code_snippet:
          "const isCurrentRow = row.a === state.inputA && (gate === 'NOT' || row.b === state.inputB);\n// Destaca fio energizado em azul e ilumina o LED de saída quando out === 1",
        what_it_does:
          'Ilumina os fios energizados e destaca na tabela-verdade exatamente qual combinação está acontecendo naquele segundo.',
        why_it_exists:
          'Conecta o símbolo abstrato do circuito à tabela matemática, acelerando o entendimento por primeiros princípios.',
        what_breaks:
          'O estudante veria apenas números isolados, perdendo a visualização direta do fluxo de sinal pelo circuito.',
        editorial_topic: 'Arquitetura de Computadores',
      },
    ],
  },
  {
    id: 'seed-api-serverless-jwt-rls',
    slug: 'api-serverless-jwt-rls',
    title: 'API Serverless com JWT e RLS',
    summary:
      'Padrão de arquitetura segura para aplicações web modernas: autenticação via token JWT, gateway serverless sem estado e isolamento por linha no PostgreSQL.',
    area: 'Web',
    stack: ['Node.js', 'PostgreSQL', 'JWT', 'Supabase'],
    repo_url: 'https://github.com/rai-silva-computer-engineering/ELO-LUME',
    demo_url: null,
    author: { full_name: 'Raí da Cruz Silva' },
    architecture_blocks: [
      {
        id: 'cliente-jwt',
        step: 1,
        title: 'Cliente SPA (Envio do JWT)',
        subtitle: 'Cabeçalho Authorization: Bearer <token>',
        icon: 'code',
        code_title: 'cliente.js — Chamada Autenticada',
        code_lang: 'JavaScript',
        code_snippet:
          "const session = await getSession();\nconst resp = await fetch('/api/verify-author', {\n  method: 'POST',\n  headers: {\n    'Content-Type': 'application/json',\n    Authorization: `Bearer ${session.access_token}`,\n  },\n});",
        what_it_does:
          'Anexa o token assinado da sessão atual no cabeçalho HTTP para provar ao servidor quem está fazendo a chamada.',
        why_it_exists:
          'Como funções serverless não guardam sessão em memória, cada requisição precisa carregar sua própria prova criptográfica de identidade.',
        what_breaks:
          'O servidor não saberia qual usuário chamou a API e rejeitaria a requisição com HTTP 401 (Não autorizado).',
        editorial_topic: 'Segurança em Aplicações Web',
      },
      {
        id: 'gateway-serverless',
        step: 2,
        title: 'Serverless API Gateway',
        subtitle: 'Validação do token + regras de negócio no servidor',
        icon: 'api',
        code_title: 'api/verify-author.js — Validação no Servidor',
        code_lang: 'JavaScript',
        code_snippet:
          "const user = await verifySupabaseJwt(token);\nif (!user?.id) {\n  return res.status(401).json({ error: 'Sessão inválida ou expirada.' });\n}\nif (!checkRateLimit(user.id)) {\n  return res.status(429).json({ error: 'Muitas tentativas.' });\n}",
        what_it_does:
          'Valida o JWT junto ao serviço de autenticação, aplica rate limit e executa regras críticas que nunca podem ficar no cliente.',
        why_it_exists:
          'Centraliza chaves secretas e travas de validação num ambiente controlado que o usuário final não consegue alterar.',
        what_breaks:
          'Regras críticas de negócio poderiam ser puladas alterando o JavaScript no DevTools do navegador.',
        editorial_topic: 'Arquitetura Backend e APIs',
      },
      {
        id: 'postgres-rls',
        step: 3,
        title: 'Supabase / PostgreSQL (RLS)',
        subtitle: 'Isolamento de dados por linha no banco',
        icon: 'database',
        code_title: 'PostgreSQL — Row Level Security',
        code_lang: 'SQL',
        code_snippet:
          'ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;\n\nCREATE POLICY "Users read own profile"\n  ON public.profiles FOR SELECT\n  USING (auth.uid() = id);',
        what_it_does:
          'Aplica um filtro automático em toda consulta SQL garantindo que cada usuário enxergue e altere apenas seus próprios registros.',
        why_it_exists:
          'Adiciona defesa em profundidade: mesmo que uma consulta esqueça o filtro WHERE no código, o banco protege os dados.',
        what_breaks:
          'Um erro simples em uma consulta poderia vazar registros privados de todos os usuários da tabela.',
        editorial_topic: 'Banco de Dados e Segurança em Nuvem',
      },
    ],
  },
];

const INITIAL_CURATED_CHALLENGES = [
  {
    id: 'seed-ch-1',
    title: 'Leitor offline de resumos para alunos sem internet estável',
    problem_statement:
      'Estudantes em áreas com sinal fraco perdem acesso às apostilas quando a conexão cai durante o trajeto ou em casa. Precisamos de um modo leve com cache local que salve capítulos lidos para estudo offline.',
    beneficiary: 'Escolas públicas e estudantes em áreas rurais',
    difficulty: 'Iniciante',
    status: 'Aberto',
    author: { full_name: 'Raí da Cruz Silva' },
  },
  {
    id: 'seed-ch-2',
    title: 'Verificador automático de contraste e legibilidade em apostilas',
    problem_statement:
      'Muitos materiais didáticos usam cores de baixo contraste ou fontes pequenas demais, dificultando a leitura para estudantes com baixa visão. Criar uma ferramenta web que analisa e sugere correções WCAG.',
    beneficiary: 'Professores, autores e estudantes com baixa visão',
    difficulty: 'Intermediário',
    status: 'Aberto',
    author: { full_name: 'Raí da Cruz Silva' },
  },
  {
    id: 'seed-ch-3',
    title: 'Painel leve de empréstimos para pequenas bibliotecas comunitárias',
    problem_statement:
      'Bibliotecas de bairro e escolas pequenas ainda controlam empréstimos de livros físicos em cadernos de papel, perdendo prazos e acervo. Criar um cadastro simples com leitor de ISBN via câmera do celular.',
    beneficiary: 'Bibliotecas escolares e comunitárias',
    difficulty: 'Intermediário',
    status: 'Em desenvolvimento',
    author: { full_name: 'Raí da Cruz Silva' },
  },
];

// Cache em memória do módulo: mantém projetos e desafios instantâneos ao entrar ou voltar para /tecnologia
let cachedProjects = null;
let cachedChallenges = null;
let cachedSubmissions = null;

function sanitizeSafeUrl(raw, { allowRelativeTech = false } = {}) {
  const val = String(raw || '').trim();
  if (!val) return null;
  if (allowRelativeTech && val.startsWith('/tecnologia')) return val;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getQueryParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    tab: params.get('tab') || 'projetos',
    lab: params.get('lab') || 'logic',
    project: params.get('project') || '',
    view: params.get('view') || '',
  };
}

function getShortDiagramLabel(rawTitle, index = 0, total = 3) {
  const t = String(rawTitle || '').trim();
  const low = t.toLowerCase();
  if (low.includes('vite') || low.includes('interface web')) return 'Vite';
  if (low.includes('cliente')) return 'Cliente';
  if (low.includes('lumeai') || low.includes('modelo ia')) return 'LumeAI';
  if (low.includes('api') || low.includes('gateway') || low.includes('serverless')) return 'API';
  if (low.includes('supabase') && total >= 4) return 'Supabase';
  if (low.includes('banco') || low.includes('postgres') || low.includes('rls')) {
    return total >= 4 ? 'Supabase' : 'Banco';
  }
  const clean = t.split('(')[0].trim();
  const firstWord = clean.split(/\s+/)[0] || `Bloco ${index + 1}`;
  return firstWord.length <= 10 ? firstWord : firstWord.slice(0, 10);
}

function renderMiniDiagram(project) {
  const area = String(project?.area || '');
  const isLogic =
    area === 'Eletrônica / IoT' ||
    String(project?.slug || '').includes('portas-logicas') ||
    String(project?.title || '').toLowerCase().includes('portas lógicas');

  if (isLogic) {
    return `
      <div class="h-32 rounded-xl bg-[#0F172A] border border-slate-800 p-3 flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 280 100" class="w-full h-full" aria-hidden="true">
          <defs>
            <pattern id="miniGrid" width="14" height="14" patternUnits="userSpaceOnUse">
              <path d="M 14 0 L 0 0 0 14" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="280" height="100" fill="url(#miniGrid)"/>
          <line x1="22" y1="30" x2="62" y2="30" stroke="#38BDF8" stroke-width="2"/>
          <line x1="22" y1="50" x2="62" y2="50" stroke="#64748B" stroke-width="2"/>
          <path d="M 62 22 L 84 22 A 18 18 0 0 1 84 58 L 62 58 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <line x1="102" y1="40" x2="128" y2="40" stroke="#38BDF8" stroke-width="2"/>
          <line x1="22" y1="74" x2="128" y2="74" stroke="#38BDF8" stroke-width="2"/>
          <path d="M 126 32 Q 138 56 126 80 L 150 80 Q 170 80 180 56 Q 170 32 150 32 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <line x1="180" y1="56" x2="202" y2="56" stroke="#38BDF8" stroke-width="2"/>
          <polygon points="202,42 202,70 226,56" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <circle cx="231" cy="56" r="4" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <line x1="235" y1="56" x2="254" y2="56" stroke="#38BDF8" stroke-width="2"/>
          <circle cx="260" cy="56" r="7" fill="#38BDF8" stroke="#BAE6FD" stroke-width="1.5"/>
        </svg>
      </div>
    `;
  }

  const blocks = Array.isArray(project?.architecture_blocks) ? project.architecture_blocks.slice(0, 4) : [];
  const labels =
    blocks.length > 0
      ? blocks.map((b, idx) => getShortDiagramLabel(b?.title, idx, blocks.length))
      : ['Cliente', 'API', 'Banco'];

  return `
    <div class="h-32 rounded-xl bg-[#F8FBFF] border border-slate-200/90 px-2.5 py-3 flex items-center justify-center overflow-hidden">
      <div class="flex items-center justify-center gap-1 w-full">
        ${labels
          .map(
            (lbl, i) => `
              <div class="flex-1 min-w-0 max-w-[76px] rounded-lg bg-white border border-slate-200 shadow-sm px-1.5 py-2 text-center">
                <div class="w-5 h-5 mx-auto mb-1 rounded-md ${
                  i === 0
                    ? 'bg-blue-50 text-blue-600'
                    : i === 1
                    ? 'bg-indigo-50 text-indigo-600'
                    : i === 2
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-sky-50 text-sky-600'
                } text-[10px] font-bold flex items-center justify-center">${i + 1}</div>
                <div class="text-[10px] font-semibold text-slate-700 whitespace-nowrap">${escapeText(lbl)}</div>
              </div>
              ${
                i < labels.length - 1
                  ? `<span class="text-slate-400 text-[11px] shrink-0">→</span>`
                  : ''
              }
            `
          )
          .join('')}
      </div>
    </div>
  `;
}

function getBlockIcon(icon) {
  switch (icon) {
    case 'api':
      return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"/></svg>`;
    case 'database':
      return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>`;
    case 'ai':
      return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z"/></svg>`;
    case 'chip':
      return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2"/><path stroke-linecap="round" d="M9 3v4m6-4v4M9 17v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4"/></svg>`;
    default:
      return `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5"/></svg>`;
  }
}

function normalizeBlocks(project) {
  const raw = Array.isArray(project?.architecture_blocks) ? project.architecture_blocks : [];
  if (raw.length > 0) {
    return raw.map((b, idx) => ({
      id: String(b?.id || `bloco-${idx + 1}`),
      step: Number(b?.step) || idx + 1,
      title: String(b?.title || `Bloco ${idx + 1}`),
      subtitle: String(b?.subtitle || 'Componente da arquitetura'),
      icon: String(b?.icon || 'code'),
      code_title: String(b?.code_title || `${b?.title || 'Bloco'} — Trecho principal`),
      code_lang: String(b?.code_lang || 'JavaScript'),
      code_snippet: String(b?.code_snippet || '// Sem trecho de código cadastrado para este bloco.'),
      what_it_does: String(b?.what_it_does || 'Executa uma responsabilidade específica dentro do fluxo do sistema.'),
      why_it_exists: String(b?.why_it_exists || 'Separa preocupações para manter o sistema modular, seguro e fácil de evoluir.'),
      what_breaks: String(b?.what_breaks || 'Sem este bloco, o fluxo principal fica incompleto ou perde uma garantia essencial.'),
      editorial_topic: String(b?.editorial_topic || project?.area || 'Arquitetura de Sistemas'),
    }));
  }

  return [
    {
      id: 'visao-geral',
      step: 1,
      title: project?.title || 'Arquitetura do Projeto',
      subtitle: project?.area || 'Visão geral do sistema',
      icon: 'code',
      code_title: 'Visão geral',
      code_lang: 'Texto',
      code_snippet: project?.summary || 'Projeto publicado no Mundo Tecnologia da EloLume.',
      what_it_does: project?.summary || 'Implementa a solução principal descrita neste projeto.',
      why_it_exists: 'Resolve um problema real de forma aberta e documentada para a comunidade.',
      what_breaks: 'Sem esta camada, a funcionalidade central do projeto deixa de existir.',
      editorial_topic: project?.area || 'Engenharia de Software',
    },
  ];
}

function renderSafeMarkdown(text) {
  const html = marked.parse(String(text || ''), { breaks: true });
  return DOMPurify.sanitize(html);
}

/**
 * Raio-X Vivo como janela/overlay sobreposta (fixed inset-0),
 * mantendo o Hub /tecnologia montado intacto por baixo para retorno instantâneo.
 */
function mountXrayOverlay({ project, onClose, onOpenLab }) {
  const existing = document.getElementById('elolume-xray-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'elolume-xray-overlay';
  overlay.className = 'fixed inset-0 z-[70] h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#F7F8FA] text-slate-900';
  document.body.appendChild(overlay);

  const prevBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const controller = new AbortController();
  const { signal } = controller;

  const blocks = normalizeBlocks(project);
  const defaultIdx = blocks.length >= 2 ? 1 : 0;

  const xrayState = {
    activeIndex: defaultIdx,
    chatByBlock: {},
    inputText: '',
    sending: false,
    copiedCode: false,
    simulatingFlow: false,
    flowTimer: null,
    removedIndex: null,
  };

  let closed = false;

  function stopFlow() {
    if (xrayState.flowTimer) {
      clearInterval(xrayState.flowTimer);
      xrayState.flowTimer = null;
    }
    xrayState.simulatingFlow = false;
  }

  function startFlow() {
    stopFlow();
    xrayState.removedIndex = null;
    xrayState.simulatingFlow = true;
    xrayState.activeIndex = 0;
    xrayState.copiedCode = false;
    renderXray();
    xrayState.flowTimer = setInterval(() => {
      if (closed || signal.aborted) {
        stopFlow();
        return;
      }
      if (xrayState.activeIndex >= blocks.length - 1) {
        stopFlow();
        renderXray();
        return;
      }
      xrayState.activeIndex += 1;
      xrayState.copiedCode = false;
      renderXray();
    }, 1200);
  }

  function cleanup() {
    if (closed) return;
    closed = true;
    stopFlow();
    controller.abort();
    document.body.style.overflow = prevBodyOverflow;
    overlay.remove();
  }

  function closeOverlay(shouldUpdateUrl = true) {
    cleanup();
    if (typeof onClose === 'function') {
      onClose(shouldUpdateUrl);
    }
  }

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeOverlay(true);
      }
    },
    { signal }
  );

  window.addEventListener(
    'popstate',
    () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') !== 'xray') {
        closeOverlay(false);
      }
    },
    { signal }
  );

  function renderBlockCard(block, idx) {
    const isActive = idx === xrayState.activeIndex;
    const isRemoved = xrayState.removedIndex === idx;
    const isAffected = xrayState.removedIndex !== null && idx > xrayState.removedIndex;

    const cardClass = isRemoved
      ? 'bg-rose-50/90 border-dashed border-rose-500 ring-2 ring-rose-500/20 opacity-90'
      : isAffected
      ? 'bg-amber-50/80 border-amber-400 shadow-sm'
      : isActive
      ? 'bg-[#F0F8FF] border-blue-600 ring-2 ring-blue-500/20 shadow-md'
      : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50/70 shadow-sm';

    const iconClass = isRemoved
      ? 'bg-rose-600 text-white'
      : isAffected
      ? 'bg-amber-500 text-white'
      : isActive
      ? 'bg-blue-600 text-white'
      : 'bg-slate-100 text-slate-600';

    const statusBadge = isRemoved
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">✕ Removido</span>`
      : isAffected
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">⚠ Afetado</span>`
      : isActive
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">${xrayState.simulatingFlow ? '⚡ Fluxo ativo' : '✓ Selecionado'}</span>`
      : `<span class="text-[10px] font-semibold text-slate-400">Bloco ${block.step}</span>`;

    return `
      <button
        type="button"
        data-xray-block="${idx}"
        class="w-full text-left rounded-2xl p-3.5 transition cursor-pointer border ${cardClass}"
      >
        <div class="flex items-center justify-between gap-2 mb-2 pointer-events-none">
          <span class="w-7 h-7 rounded-lg flex items-center justify-center ${iconClass}">
            ${getBlockIcon(block.icon)}
          </span>
          ${statusBadge}
        </div>
        <div class="text-xs sm:text-sm font-bold leading-snug pointer-events-none ${
          isRemoved ? 'text-rose-900 line-through' : 'text-slate-900'
        }">
          ${block.step}. ${escapeText(block.title)}
        </div>
        <div class="text-[11px] text-slate-500 mt-1 leading-relaxed pointer-events-none">
          ${escapeText(block.subtitle)}
        </div>
      </button>
    `;
  }

  function renderArchitectureDiagram() {
    if (blocks.length === 4) {
      return `
        <div class="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
          <div>${renderBlockCard(blocks[0], 0)}</div>
          <div class="hidden md:flex flex-col items-center text-blue-500 px-0.5">
            <span class="text-[10px] font-semibold text-slate-400 mb-0.5">Fluxo</span>
            <svg class="w-7 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 28 20"><path stroke-linecap="round" stroke-linejoin="round" d="M2 10h22m0 0-5-5m5 5-5 5"/></svg>
          </div>
          <div>${renderBlockCard(blocks[1], 1)}</div>
          <div class="hidden md:flex flex-col items-center justify-center text-blue-500 px-0.5">
            <svg class="w-7 h-20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 28 80">
              <path stroke-linecap="round" stroke-linejoin="round" d="M2 40h8c4 0 4-22 10-22h6m0 0-4-4m4 4-4 4"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M10 40c4 0 4 22 10 22h6m0 0-4-4m4 4-4 4"/>
            </svg>
          </div>
          <div class="space-y-3">
            ${renderBlockCard(blocks[2], 2)}
            ${renderBlockCard(blocks[3], 3)}
          </div>
        </div>
      `;
    }

    return `
      <div class="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center gap-3">
        ${blocks
          .map(
            (b, idx) => `
              <div class="flex-1 min-w-[180px]">${renderBlockCard(b, idx)}</div>
              ${
                idx < blocks.length - 1
                  ? `<div class="hidden md:flex items-center justify-center text-blue-500 shrink-0">
                      <svg class="w-6 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 20"><path stroke-linecap="round" stroke-linejoin="round" d="M2 10h18m0 0-5-5m5 5-5 5"/></svg>
                    </div>`
                  : ''
              }
            `
          )
          .join('')}
      </div>
    `;
  }

  async function sendQuestion(rawQuestion) {
    const question = String(rawQuestion || '').trim();
    if (!question || xrayState.sending) return;

    let token = '';
    try {
      const session = await getSession();
      token = session?.access_token || '';
    } catch {
      token = '';
    }

    if (!token) {
      showToast('Entre na sua conta EloLume para perguntar à LumeAI.', 'info');
      openAuthModal('login');
      return;
    }

    const activeBlock = blocks[xrayState.activeIndex] || blocks[0];
    const blockId = activeBlock.id;
    const history = xrayState.chatByBlock[blockId] || [];

    xrayState.chatByBlock[blockId] = [...history, { role: 'user', text: question }];
    xrayState.inputText = '';
    xrayState.sending = true;
    renderXray();

    const safeQuestion = question.slice(0, 500);
    const contextualPrompt = [
      `[Modo Raio-X Vivo — Projeto: "${String(project?.title || '').slice(0, 100)}" | Área: ${String(project?.area || 'Tecnologia').slice(0, 40)}]`,
      `[Bloco ${activeBlock.step}: ${String(activeBlock.title || '').slice(0, 100)} (${String(activeBlock.subtitle || '').slice(0, 100)})]`,
      `Pergunta do estudante: ${safeQuestion}`,
      `Responda de forma clara, didática e por primeiros princípios em português do Brasil.`,
      `O que faz: ${String(activeBlock.what_it_does || '').slice(0, 220)}`,
      `Por que existe: ${String(activeBlock.why_it_exists || '').slice(0, 220)}`,
      `O que quebra sem ele: ${String(activeBlock.what_breaks || '').slice(0, 220)}`,
      `Código:\n${String(activeBlock.code_snippet || '').slice(0, 520)}`,
    ]
      .join('\n')
      .slice(0, 1950);

    try {
      const resp = await fetch('/api/lumi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: contextualPrompt,
          context: { world: 'tecnologia-xray' },
          history: history.slice(-4),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data?.error || 'Não foi possível consultar a LumeAI agora.');
      }
      xrayState.chatByBlock[blockId] = [
        ...(xrayState.chatByBlock[blockId] || []),
        { role: 'model', text: data.reply || 'Não recebi uma resposta agora.' },
      ];
    } catch (err) {
      showToast(err?.message || 'Erro ao conversar com a LumeAI.', 'error');
      xrayState.chatByBlock[blockId] = [
        ...(xrayState.chatByBlock[blockId] || []),
        { role: 'model', text: 'Não consegui responder neste instante. Tente enviar novamente em alguns segundos.' },
      ];
    } finally {
      xrayState.sending = false;
      renderXray();
    }
  }

  function renderXray() {
    const activeBlock = blocks[xrayState.activeIndex] || blocks[0];
    const messages = xrayState.chatByBlock[activeBlock.id] || [];
    const stackList = Array.isArray(project?.stack) ? project.stack : [];
    const isInternalLab = typeof project?.demo_url === 'string' && project.demo_url.startsWith('/tecnologia?tab=lab');

    overlay.innerHTML = `
      <!-- Barra superior azul-gelo com botão ✕ Fechar bem visível no canto direito -->
      <header class="shrink-0 bg-[#F0F8FF] border-b border-[#BFDBFE] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            id="xray-back-btn"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold shadow-sm transition cursor-pointer shrink-0"
          >← Tecnologia</button>
          <span class="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#BFDBFE] text-blue-700 text-[11px] font-bold shrink-0">
            ⚡ Raio-X Vivo
          </span>
          <h1 class="text-sm sm:text-base font-extrabold text-slate-900 truncate">
            ${escapeText(project?.title || 'Projeto')}
          </h1>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          ${
            stackList.length > 0
              ? `<div class="hidden 2xl:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-[#BFDBFE] text-[11px] font-medium text-slate-600">
                  ${stackList.map((s) => escapeText(s)).join(' • ')}
                </div>`
              : ''
          }
          ${
            isInternalLab
              ? `<button
                  type="button"
                  id="xray-open-lab-btn"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                >🧪 Testar Lab</button>`
              : ''
          }
          ${
            project?.repo_url
              ? `<a
                  href="${escapeText(project.repo_url)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-external-link="true"
                  class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition shrink-0"
                >Ver no GitHub ↗</a>`
              : ''
          }
          <button
            type="button"
            id="xray-close-btn"
            title="Fechar Raio-X Vivo (Esc)"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition cursor-pointer shrink-0"
          >✕ Fechar</button>
        </div>
      </header>

      <!-- Divisão 55% / 45% travada na altura restante -->
      <div class="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[55%_45%] overflow-hidden">
        <!-- Esquerda: Mapa Vivo da Arquitetura + Código (scroll próprio) -->
        <section class="min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200">
          <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-sm sm:text-base font-bold text-slate-900">Mapa Vivo da Arquitetura</h2>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="xray-toggle-flow-btn"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                    xrayState.simulatingFlow
                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                      : 'bg-[#F0F8FF] hover:bg-blue-100 border-[#BFDBFE] text-blue-800'
                  }"
                >${xrayState.simulatingFlow ? '⏹ Parar fluxo' : '▶ Simular fluxo'}</button>
                <button
                  type="button"
                  id="xray-toggle-remove-btn"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                    xrayState.removedIndex !== null
                      ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white shadow-sm'
                      : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                  }"
                >${xrayState.removedIndex !== null ? '↺ Restaurar bloco' : '⚠ Simular remoção'}</button>
              </div>
            </div>

            <div class="rounded-xl bg-[#F8FBFF] border border-slate-200/80 p-3.5 sm:p-4 space-y-3">
              ${renderArchitectureDiagram()}
              ${
                xrayState.removedIndex !== null
                  ? `<div class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2 text-xs text-rose-900">
                      <div class="space-y-0.5 min-w-0 flex-1">
                        <div class="font-bold">⚠ Simulação de falha — Bloco ${(blocks[xrayState.removedIndex] || activeBlock).step} removido:</div>
                        <p class="text-rose-800 leading-relaxed">${escapeText((blocks[xrayState.removedIndex] || activeBlock).what_breaks)}</p>
                      </div>
                      <button
                        type="button"
                        id="xray-restore-inline-btn"
                        class="px-2.5 py-1 rounded-lg bg-white border border-rose-200 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold shrink-0 cursor-pointer"
                      >↺ Restaurar</button>
                    </div>`
                  : ''
              }
            </div>

            <!-- Trecho principal de código do bloco ativo (sem botão Minimizar: apenas linguagem + Copiar) -->
            <div class="rounded-2xl overflow-hidden border border-slate-800 bg-[#0F172A] shadow-sm">
              <div class="px-4 py-2.5 bg-[#1E293B] border-b border-slate-700/80 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-xs font-mono text-slate-200 truncate">${escapeText(activeBlock.code_title)}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-mono">
                    ${escapeText(activeBlock.code_lang)}
                  </span>
                  <button
                    type="button"
                    id="xray-copy-code-btn"
                    class="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 text-[11px] font-semibold transition cursor-pointer"
                  >${xrayState.copiedCode ? '✓ Copiado' : 'Copiar'}</button>
                  <button
                    type="button"
                    id="xray-minimize-to-cards-btn"
                    title="Minimizar e voltar direto para os cards (Esc)"
                    class="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-blue-600 text-slate-100 text-[11px] font-semibold transition cursor-pointer"
                  >— Minimizar</button>
                </div>
              </div>
              <pre class="p-4 text-xs font-mono text-sky-100 overflow-x-auto leading-relaxed"><code>${escapeText(activeBlock.code_snippet)}</code></pre>
            </div>
          </div>
        </section>

        <!-- Direita: LumeAI • Modo Raio-X (scroll próprio + chips + input fixo) -->
        <aside class="min-h-0 flex flex-col bg-white overflow-hidden">
          <div class="shrink-0 px-5 py-4 border-b border-slate-100 flex items-center gap-3">
            <img
              src="${VISUAL_ASSETS.lumeaiMenuIcon}"
              alt="LumeAI"
              class="w-10 h-10 rounded-full object-cover shadow-sm shrink-0"
            />
            <div class="min-w-0">
              <div class="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                LumeAI • Modo Raio-X
              </div>
              <span class="inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700 text-[11px] font-semibold truncate max-w-full">
                Bloco ${activeBlock.step}: ${escapeText(activeBlock.title)}
              </span>
            </div>
          </div>

          <!-- Conteúdo rolável: Primeiros Princípios + Ponte Editorial + Chat -->
          <div id="xray-lume-scroll" class="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-500">
              LumeAI — Primeiros Princípios
            </div>

            <div class="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100 shadow-sm">
              <div class="p-3.5 flex items-start gap-3">
                <span class="w-8 h-8 rounded-xl bg-[#F0F8FF] border border-[#BFDBFE] text-blue-600 flex items-center justify-center shrink-0 text-sm">⚙</span>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900">O que faz</div>
                  <p class="text-xs text-slate-600 leading-relaxed mt-0.5">${escapeText(activeBlock.what_it_does)}</p>
                </div>
              </div>

              <div class="p-3.5 flex items-start gap-3">
                <span class="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0 text-sm">🔒</span>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900">Por que existe</div>
                  <p class="text-xs text-slate-600 leading-relaxed mt-0.5">${escapeText(activeBlock.why_it_exists)}</p>
                </div>
              </div>

              <div class="p-3.5 flex items-start gap-3">
                <span class="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 text-sm">⚠</span>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900">O que quebra se você remover</div>
                  <p class="text-xs text-slate-600 leading-relaxed mt-0.5">${escapeText(activeBlock.what_breaks)}</p>
                </div>
              </div>
            </div>

            <!-- Ponte para o Mundo Editorial -->
            <button
              type="button"
              id="xray-editorial-bridge"
              class="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FEF6E4] border border-[#FDE68A] text-amber-950 text-xs font-semibold transition cursor-pointer text-left"
            >
              <span class="truncate">📖 Aprofundar no Editorial: ${escapeText(activeBlock.editorial_topic)}</span>
              <span class="shrink-0">→</span>
            </button>

            <!-- Ponte para o Mundo Social -->
            <button
              type="button"
              id="xray-social-bridge"
              class="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#F5F3FF] hover:bg-violet-100 border border-violet-200 text-violet-900 text-xs font-semibold transition cursor-pointer text-left"
            >
              <span class="truncate">🆘 Travei no Bloco ${activeBlock.step} — Perguntar no Social</span>
              <span class="shrink-0">→</span>
            </button>

            ${
              messages.length > 0
                ? `<div class="space-y-3 pt-2 border-t border-slate-100">
                    <div class="flex items-center justify-between gap-2">
                      <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Conversa sobre este bloco
                      </div>
                      <button
                        type="button"
                        id="xray-clear-chat-btn"
                        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-[11px] font-semibold transition cursor-pointer"
                      >✕ Limpar conversa</button>
                    </div>
                    ${messages
                      .map((msg) =>
                        msg.role === 'user'
                          ? `<div class="flex justify-end">
                              <div class="max-w-[88%] rounded-2xl rounded-br-sm bg-blue-600 text-white px-3.5 py-2.5 text-xs leading-relaxed">
                                ${escapeText(msg.text)}
                              </div>
                            </div>`
                          : `<div class="rounded-2xl rounded-bl-sm bg-[#F8FBFF] border border-[#BFDBFE] px-3.5 py-3 text-xs text-slate-800 leading-relaxed prose prose-xs max-w-none">
                              ${renderSafeMarkdown(msg.text)}
                            </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }

            ${
              xrayState.sending
                ? `<div class="rounded-2xl bg-[#F0F8FF] border border-[#BFDBFE] px-3.5 py-2.5 text-xs text-blue-800 animate-pulse">
                    LumeAI analisando o bloco "${escapeText(activeBlock.title)}"...
                  </div>`
                : ''
            }
          </div>

          <!-- 3 chips de pergunta em 1 clique + campo fixo na base -->
          <div class="shrink-0 border-t border-slate-200 bg-white px-3.5 pt-2.5 pb-3.5 space-y-2">
            <div class="flex flex-wrap gap-1.5">
              ${XRAY_QUICK_CHIPS.map(
                (chip) => `
                  <button
                    type="button"
                    data-xray-chip="${escapeText(chip)}"
                    ${xrayState.sending ? 'disabled' : ''}
                    class="px-2.5 py-1 rounded-full bg-[#F0F8FF] hover:bg-blue-100/80 border border-[#BFDBFE] text-blue-800 disabled:opacity-50 text-[11px] font-medium transition cursor-pointer"
                  >${escapeText(chip)}</button>
                `
              ).join('')}
            </div>

            <form id="xray-chat-form" class="flex items-center gap-2">
              <input
                type="text"
                id="xray-chat-input"
                value="${escapeText(xrayState.inputText)}"
                placeholder="Pergunte à LumeAI sobre este bloco..."
                ${xrayState.sending ? 'disabled' : ''}
                class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                ${xrayState.sending ? 'disabled' : ''}
                aria-label="Enviar pergunta à LumeAI"
                class="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"/></svg>
              </button>
            </form>
          </div>
        </aside>
      </div>
    `;

    const scrollBox = overlay.querySelector('#xray-lume-scroll');
    if (scrollBox && (messages.length > 0 || xrayState.sending)) {
      scrollBox.scrollTop = scrollBox.scrollHeight;
    }
  }

  overlay.addEventListener(
    'input',
    (e) => {
      if (e.target && e.target.id === 'xray-chat-input') {
        xrayState.inputText = e.target.value;
      }
    },
    { signal }
  );

  overlay.addEventListener(
    'click',
    async (e) => {
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;

      if (target.closest('#xray-toggle-flow-btn')) {
        e.preventDefault();
        e.stopPropagation();
        if (xrayState.simulatingFlow) {
          stopFlow();
          renderXray();
        } else {
          startFlow();
        }
        return;
      }

      if (target.closest('#xray-toggle-remove-btn') || target.closest('#xray-restore-inline-btn')) {
        e.preventDefault();
        e.stopPropagation();
        stopFlow();
        if (xrayState.removedIndex !== null) {
          xrayState.removedIndex = null;
        } else {
          xrayState.removedIndex = xrayState.activeIndex;
        }
        renderXray();
        return;
      }

      const blockBtn = target.closest('[data-xray-block]');
      if (blockBtn) {
        e.preventDefault();
        e.stopPropagation();
        stopFlow();
        const nextIdx = Number(blockBtn.getAttribute('data-xray-block'));
        if (Number.isInteger(nextIdx) && nextIdx >= 0 && nextIdx < blocks.length) {
          xrayState.activeIndex = nextIdx;
          xrayState.copiedCode = false;
          renderXray();
        }
        return;
      }

      const chipBtn = target.closest('[data-xray-chip]');
      if (chipBtn) {
        e.preventDefault();
        e.stopPropagation();
        await sendQuestion(chipBtn.getAttribute('data-xray-chip') || '');
        return;
      }

      if (target.closest('#xray-clear-chat-btn')) {
        e.preventDefault();
        e.stopPropagation();
        const activeBlock = blocks[xrayState.activeIndex] || blocks[0];
        xrayState.chatByBlock[activeBlock.id] = [];
        renderXray();
        const scrollBox = overlay.querySelector('#xray-lume-scroll');
        if (scrollBox) scrollBox.scrollTop = 0;
        return;
      }

      if (
        target.closest('#xray-back-btn') ||
        target.closest('#xray-close-btn') ||
        target.closest('#xray-minimize-to-cards-btn')
      ) {
        e.preventDefault();
        e.stopPropagation();
        closeOverlay(true);
        return;
      }

      if (target.closest('#xray-open-lab-btn')) {
        e.preventDefault();
        e.stopPropagation();
        closeOverlay(true);
        if (typeof onOpenLab === 'function') {
          onOpenLab(project.demo_url || '/tecnologia?tab=lab&lab=logic');
        }
        return;
      }

      if (target.closest('#xray-editorial-bridge')) {
        e.preventDefault();
        e.stopPropagation();
        const activeBlock = blocks[xrayState.activeIndex] || blocks[0];
        const topic = String(activeBlock?.editorial_topic || '').trim();
        cleanup();
        navigate('/editorial');
        if (topic) {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('elolume:editorial-search', { detail: { query: topic } }));
          }, 140);
        }
        return;
      }

      if (target.closest('#xray-social-bridge')) {
        e.preventDefault();
        e.stopPropagation();
        const activeBlock = blocks[xrayState.activeIndex] || blocks[0];
        const authorName = project?.author?.full_name || '';
        const params = new URLSearchParams({
          type: 'duvida',
          world: 'tecnologia',
          niche: 'projetos',
          refType: 'project',
          refId: String(project?.id || ''),
          refTitle: String(project?.title || 'Projeto do Raio-X Vivo'),
          refSubtitle: activeBlock ? `Bloco ${activeBlock.step}: ${activeBlock.title}` : '',
          refUrl: `/tecnologia?project=${encodeURIComponent(project?.id || '')}&view=xray`,
          mention: authorName,
        });
        cleanup();
        navigate(`/social?${params.toString()}`);
        return;
      }

      if (target.closest('#xray-copy-code-btn')) {
        e.preventDefault();
        e.stopPropagation();
        const activeBlock = blocks[xrayState.activeIndex] || blocks[0];
        try {
          await navigator.clipboard.writeText(activeBlock.code_snippet);
          xrayState.copiedCode = true;
          renderXray();
          setTimeout(() => {
            if (!signal.aborted) {
              xrayState.copiedCode = false;
              renderXray();
            }
          }, 1800);
        } catch {
          showToast('Não foi possível copiar automaticamente.', 'error');
        }
      }
    },
    { signal }
  );

  overlay.addEventListener(
    'submit',
    async (e) => {
      if (e.target && e.target.id === 'xray-chat-form') {
        e.preventDefault();
        e.stopPropagation();
        await sendQuestion(xrayState.inputText);
      }
    },
    { signal }
  );

  renderXray();
  return cleanup;
}

function defaultProjectBlocksDraft() {
  return [
    {
      title: 'Interface / Entrada',
      subtitle: 'Camada de interação com o usuário',
      what_it_does: '',
      why_it_exists: '',
      what_breaks: '',
      code_snippet: '',
    },
    {
      title: 'Lógica / Servidor',
      subtitle: 'Processamento principal e regras de negócio',
      what_it_does: '',
      why_it_exists: '',
      what_breaks: '',
      code_snippet: '',
    },
  ];
}

export async function mount(stage, context = {}) {
  const { store, services = {} } = context;
  const db = services.db;
  const controller = new AbortController();
  const { signal } = controller;

  const initialQuery = getQueryParams();

  const state = {
    tab: ['projetos', 'lab', 'desafios'].includes(initialQuery.tab) ? initialQuery.tab : 'projetos',
    activeLab: initialQuery.lab === 'sort' ? 'sort' : 'logic',
    selectedArea: 'Todos',
    searchQuery: '',
    // Exibição instantânea com cache em memória ou os 3 projetos curados (zero flash de "Carregando...")
    projects: cachedProjects || INITIAL_CURATED_PROJECTS,
    challenges: cachedChallenges || INITIAL_CURATED_CHALLENGES,
    submissions: cachedSubmissions || [],
    expandedChallengeId: null,
    submittingChallengeId: null,
    openCardMenuId: null,
    xrayCleanup: null,
    labCleanup: null,
    showProjectModal: false,
    showChallengeModal: false,
    editingProjectId: null,
    generatingBlocks: false,
    saving: false,
    projectDraft: {
      title: '',
      area: 'Sistemas',
      stack: '',
      summary: '',
      repo_url: '',
      demo_url: '',
    },
    draftBlocks: defaultProjectBlocksDraft(),
  };

  function getUser() {
    return store?.getState?.()?.user || null;
  }

  function updateHeaderSearchPlaceholder(isTechHub) {
    const input = document.getElementById('global-search-input');
    if (!input) return;
    input.placeholder = isTechHub
      ? 'Pesquisar projetos, laboratórios ou desafios...'
      : 'Pesquisar na EloLume...';
  }

  function teardownXray() {
    if (typeof state.xrayCleanup === 'function') {
      state.xrayCleanup();
      state.xrayCleanup = null;
    }
  }

  function teardownLab() {
    if (typeof state.labCleanup === 'function') {
      state.labCleanup();
      state.labCleanup = null;
    }
  }

  function openXray(project, pushHistory = true) {
    if (!getUser()) {
      showToast('Crie sua conta gratuita ou entre na EloLume para explorar o Raio-X Vivo completo.', 'info');
      openAuthModal('signup');
      return;
    }
    teardownXray();
    state.openCardMenuId = null;
    if (pushHistory) {
      const url = `/tecnologia?project=${encodeURIComponent(project.id)}&view=xray`;
      window.history.pushState({}, '', url);
    }
    state.xrayCleanup = mountXrayOverlay({
      project,
      onClose: (shouldUpdateUrl) => {
        state.xrayCleanup = null;
        if (shouldUpdateUrl) {
          window.history.replaceState({}, '', '/tecnologia');
        }
        // Hub permanece montado intacto por baixo — volta instantânea sem recarregar!
      },
      onOpenLab: (demoUrl) => {
        const nextLab = String(demoUrl || '').includes('lab=sort') ? 'sort' : 'logic';
        state.tab = 'lab';
        state.activeLab = nextLab;
        window.history.pushState({}, '', `/tecnologia?tab=lab&lab=${nextLab}`);
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }

  async function syncDataInBackground() {
    try {
      const userId = getUser()?.id || null;
      const [projects, challenges, submissions] = await Promise.all([
        db.listTechProjects({ includeDraftsForUserId: userId }),
        db.listTechChallenges(),
        typeof db.listTechChallengeSubmissions === 'function'
          ? db.listTechChallengeSubmissions().catch(() => [])
          : Promise.resolve([]),
      ]);

      if (signal.aborted) return;

      if (Array.isArray(projects) && projects.length > 0) {
        cachedProjects = projects;
        state.projects = projects;
      }
      if (Array.isArray(challenges) && challenges.length > 0) {
        cachedChallenges = challenges;
        state.challenges = challenges;
      }
      if (Array.isArray(submissions)) {
        cachedSubmissions = submissions;
        state.submissions = submissions;
      }

      render();

      const qp = getQueryParams();
      if (qp.view === 'xray' && qp.project && !state.xrayCleanup) {
        let found = state.projects.find((p) => p.id === qp.project);
        if (!found) {
          found = await db.getTechProject(qp.project);
        }
        if (found && !signal.aborted) {
          openXray(found, false);
        }
      }
    } catch (err) {
      if (!signal.aborted) {
        showToast(err?.message || 'Erro ao sincronizar projetos do Mundo Tecnologia.', 'error');
      }
    }
  }

  function getFilteredProjects() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (state.selectedArea !== 'Todos' && p.area !== state.selectedArea) return false;
      if (!q) return true;
      const text = [p.title, p.summary, p.area, ...(Array.isArray(p.stack) ? p.stack : []), p.author?.full_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }

  function getFilteredChallenges() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.challenges.filter((c) => {
      if (!q) return true;
      const text = [c.title, c.problem_statement, c.beneficiary, c.difficulty, c.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }

  function renderProjectCard(project, idx) {
    const user = getUser();
    const isOwner = Boolean(user?.id && project.author_id && project.author_id === user.id);
    const isMenuOpen = state.openCardMenuId === project.id;
    const authorName = project.author?.full_name || 'Comunidade EloLume';
    const authorAvatar = project.author?.avatar_url || '';
    const stack = Array.isArray(project.stack) ? project.stack.slice(0, 4) : [];
    const isLabDemo = typeof project.demo_url === 'string' && project.demo_url.startsWith('/tecnologia?tab=lab');

    const badgeLabel =
      idx === 0 && state.selectedArea === 'Todos' && !state.searchQuery
        ? `DESTAQUE • ${String(project.area || 'SISTEMAS').toUpperCase()}`
        : String(project.area || 'TECNOLOGIA').toUpperCase();

    return `
      <article class="rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4 relative">
        <div class="space-y-3.5">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700 text-[10px] font-bold tracking-wide">
              ${escapeText(badgeLabel)}
            </span>
            ${
              isOwner
                ? `<div class="relative">
                    <button
                      type="button"
                      data-tech-card-menu="${escapeText(project.id)}"
                      aria-label="Opções do projeto"
                      class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center text-base leading-none transition cursor-pointer"
                    >⋯</button>
                    ${
                      isMenuOpen
                        ? `<div class="absolute right-0 top-8 z-20 w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1">
                            <button
                              type="button"
                              data-tech-edit-project="${escapeText(project.id)}"
                              class="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                            >Editar projeto</button>
                            <button
                              type="button"
                              data-tech-delete-project="${escapeText(project.id)}"
                              class="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            >Excluir projeto</button>
                          </div>`
                        : ''
                    }
                  </div>`
                : ''
            }
          </div>

          <div>
            <h3 class="text-base font-bold text-slate-900 leading-snug">${escapeText(project.title)}</h3>
            <p class="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">${escapeText(project.summary)}</p>
          </div>

          ${renderMiniDiagram(project)}

          ${
            stack.length > 0
              ? `<div class="flex flex-wrap gap-1.5">
                  ${stack
                    .map(
                      (tech) =>
                        `<span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">${escapeText(
                          tech
                        )}</span>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="space-y-3 pt-2 border-t border-slate-100">
          <div class="flex items-center gap-2">
            ${
              authorAvatar
                ? `<img src="${escapeText(authorAvatar)}" alt="${escapeText(authorName)}" class="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0" />`
                : `<span class="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">${escapeText(
                    getInitials(authorName)
                  )}</span>`
            }
            <span class="text-xs font-medium text-slate-600 truncate">${escapeText(authorName)}</span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-tech-open-xray="${escapeText(project.id)}"
              class="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer text-center"
            >⚡ Abrir Raio-X Vivo</button>

            ${
              isLabDemo
                ? `<button
                    type="button"
                    data-tech-open-lab="${escapeText(project.demo_url)}"
                    class="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer text-center"
                  >🧪 Testar Lab</button>`
                : project.repo_url
                ? `<a
                    href="${escapeText(project.repo_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-external-link="true"
                    class="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition text-center"
                  >&lt;/&gt; Código</a>`
                : `<button
                    type="button"
                    data-tech-open-xray="${escapeText(project.id)}"
                    class="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer text-center"
                  >Detalhes</button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderChallengesTab() {
    const list = getFilteredChallenges();
    const user = getUser();

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-slate-900">Desafios Reais em Aberto</h2>
            <p class="text-xs text-slate-500">Problemas concretos de escolas, estudantes e comunidades aguardando solução aberta.</p>
          </div>
          <button
            type="button"
            id="tech-new-challenge-btn"
            class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
          >+ Propor Desafio</button>
        </div>

        ${
          list.length === 0
            ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                Nenhum desafio encontrado para este filtro.
              </div>`
            : `<div class="space-y-3">
                ${list
                  .map((ch) => {
                    const isOwner = Boolean(user?.id && ch.author_id && ch.author_id === user.id);
                    const statusClass =
                      ch.status === 'Resolvido'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : ch.status === 'Em desenvolvimento'
                        ? 'bg-[#FEF6E4] border-[#FDE68A] text-amber-900'
                        : 'bg-[#F0F8FF] border-[#BFDBFE] text-blue-800';
                    const diffClass =
                      ch.difficulty === 'Avançado'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : ch.difficulty === 'Iniciante'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200';

                    return `
                      <article class="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-3">
                        <div class="flex flex-wrap items-start justify-between gap-3">
                          <div class="space-y-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusClass}">
                                ${escapeText(ch.status)}
                              </span>
                              <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${diffClass}">
                                ${escapeText(ch.difficulty)}
                              </span>
                            </div>
                            <h3 class="text-base font-bold text-slate-900">${escapeText(ch.title)}</h3>
                          </div>

                          ${
                            isOwner
                              ? `<div class="flex items-center gap-2 shrink-0">
                                  <select
                                    data-challenge-status-select="${escapeText(ch.id)}"
                                    class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                                  >
                                    ${['Aberto', 'Em desenvolvimento', 'Resolvido']
                                      .map(
                                        (st) =>
                                          `<option value="${st}" ${ch.status === st ? 'selected' : ''}>${st}</option>`
                                      )
                                      .join('')}
                                  </select>
                                  <button
                                    type="button"
                                    data-challenge-delete="${escapeText(ch.id)}"
                                    class="text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                                  >Excluir</button>
                                </div>`
                              : ''
                          }
                        </div>

                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeText(ch.problem_statement)}</p>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                          <span><strong>Quem se beneficia:</strong> ${escapeText(ch.beneficiary)}</span>
                          <span>Proposto por <strong>${escapeText(ch.author?.full_name || 'Comunidade EloLume')}</strong></span>
                        </div>

                        ${(() => {
                          const chSubs = state.submissions.filter((s) => s.challenge_id === ch.id);
                          const isExpanded = state.expandedChallengeId === ch.id;
                          return `
                            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                              <button
                                type="button"
                                data-challenge-toggle-subs="${escapeText(ch.id)}"
                                class="text-xs font-semibold text-slate-600 hover:text-blue-700 transition cursor-pointer"
                              >${isExpanded ? '▾' : '▸'} Soluções enviadas (${chSubs.length})</button>
                              <button
                                type="button"
                                data-challenge-submit-open="${escapeText(ch.id)}"
                                class="px-3.5 py-1.5 rounded-xl bg-[#F0F8FF] hover:bg-blue-100 border border-[#BFDBFE] text-blue-800 text-xs font-semibold transition cursor-pointer"
                              >🚀 Enviar minha solução</button>
                            </div>
                            ${
                              isExpanded
                                ? `<div class="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
                                    ${
                                      chSubs.length === 0
                                        ? `<p class="text-xs text-slate-500">Nenhuma solução enviada ainda. Seja o primeiro a resolver este desafio real!</p>`
                                        : chSubs
                                            .map((sub) => {
                                              const isSubOwner = Boolean(user?.id && sub.author_id === user.id);
                                              const linkedProj = sub.project_id
                                                ? state.projects.find((p) => p.id === sub.project_id)
                                                : null;
                                              return `
                                                <div class="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
                                                  <div class="flex flex-wrap items-start justify-between gap-2">
                                                    <div class="min-w-0">
                                                      <div class="text-xs font-bold text-slate-900">${escapeText(sub.title)}</div>
                                                      <div class="text-[11px] text-slate-500">Por ${escapeText(sub.author?.full_name || 'Estudante EloLume')}</div>
                                                    </div>
                                                    ${
                                                      isSubOwner
                                                        ? `<button type="button" data-submission-delete="${escapeText(sub.id)}" class="text-[11px] text-slate-400 hover:text-rose-600 cursor-pointer">Excluir</button>`
                                                        : ''
                                                    }
                                                  </div>
                                                  <p class="text-xs text-slate-600 leading-relaxed">${escapeText(sub.description)}</p>
                                                  <div class="flex flex-wrap items-center gap-2 pt-1">
                                                    ${
                                                      linkedProj
                                                        ? `<button type="button" data-tech-open-xray="${escapeText(linkedProj.id)}" class="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer">⚡ Ver Raio-X: ${escapeText(linkedProj.title)}</button>`
                                                        : ''
                                                    }
                                                    ${
                                                      sub.repo_url
                                                        ? `<a href="${escapeText(sub.repo_url)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold">&lt;/&gt; Repositório ↗</a>`
                                                        : ''
                                                    }
                                                    ${
                                                      sub.demo_url
                                                        ? `<a href="${escapeText(sub.demo_url)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold">▶ Demo ao vivo ↗</a>`
                                                        : ''
                                                    }
                                                  </div>
                                                </div>
                                              `;
                                            })
                                            .join('')
                                    }
                                  </div>`
                                : ''
                            }
                          `;
                        })()}
                      </article>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;
  }

  function renderProjectModal() {
    if (!state.showProjectModal) return '';
    return `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" data-modal-backdrop="project">
        <div class="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-extrabold text-slate-900">${state.editingProjectId ? 'Editar Projeto no Mundo Tecnologia' : 'Publicar Projeto no Mundo Tecnologia'}</h3>
              <p class="text-xs text-slate-500">Compartilhe a arquitetura do seu projeto para que outros aprendam no Raio-X Vivo.</p>
            </div>
            <button type="button" data-close-modal class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">✕</button>
          </div>

          <form id="tech-project-form" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-700 mb-1">Título do projeto *</label>
                <input name="title" data-project-field="title" value="${escapeText(state.projectDraft.title)}" required placeholder="Ex.: Monitor de Umidade com ESP32" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Área *</label>
                <select name="area" data-project-field="area" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white">
                  ${AREAS.filter((a) => a !== 'Todos')
                    .map((a) => `<option value="${escapeText(a)}" ${state.projectDraft.area === a ? 'selected' : ''}>${escapeText(a)}</option>`)
                    .join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Stack (separada por vírgula)</label>
                <input name="stack" data-project-field="stack" value="${escapeText(state.projectDraft.stack)}" placeholder="JavaScript, Node.js, PostgreSQL" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-700 mb-1">Resumo do projeto *</label>
                <textarea name="summary" data-project-field="summary" required rows="2" placeholder="Explique em 1 ou 2 frases o que este projeto resolve." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">${escapeText(state.projectDraft.summary)}</textarea>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Link do GitHub (opcional)</label>
                <input name="repo_url" data-project-field="repo_url" value="${escapeText(state.projectDraft.repo_url)}" type="url" placeholder="https://github.com/..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Link de Demo (opcional)</label>
                <input name="demo_url" data-project-field="demo_url" value="${escapeText(state.projectDraft.demo_url)}" type="url" placeholder="https://..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div class="space-y-3 pt-2 border-t border-slate-100">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-600">Blocos do Raio-X Vivo</span>
                <div class="flex items-center gap-2.5">
                  <button
                    type="button"
                    id="tech-ai-draft-blocks-btn"
                    ${state.generatingBlocks ? 'disabled' : ''}
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F8FF] hover:bg-blue-100 border border-[#BFDBFE] text-blue-700 disabled:opacity-50 text-xs font-semibold transition cursor-pointer"
                  >${state.generatingBlocks ? 'Gerando com LumeAI...' : '✨ Gerar blocos com a LumeAI'}</button>
                  <button type="button" id="tech-add-block-btn" class="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">+ Adicionar bloco</button>
                </div>
              </div>

              ${state.draftBlocks
                .map(
                  (blk, i) => `
                    <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                      <div class="flex items-center justify-between">
                        <span class="text-xs font-bold text-slate-700">Bloco ${i + 1}</span>
                        ${
                          state.draftBlocks.length > 1
                            ? `<button type="button" data-remove-draft-block="${i}" class="text-[11px] text-rose-600 cursor-pointer">Remover</button>`
                            : ''
                        }
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input data-blk-idx="${i}" data-blk-field="title" value="${escapeText(blk.title)}" placeholder="Nome do bloco (ex.: API Serverless)" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="subtitle" value="${escapeText(blk.subtitle)}" placeholder="Subtítulo curto" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="what_it_does" value="${escapeText(blk.what_it_does)}" placeholder="O que faz?" class="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="why_it_exists" value="${escapeText(blk.why_it_exists)}" placeholder="Por que existe?" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="what_breaks" value="${escapeText(blk.what_breaks)}" placeholder="O que quebra se remover?" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <textarea data-blk-idx="${i}" data-blk-field="code_snippet" rows="2" placeholder="Trecho principal de código (opcional)" class="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono">${escapeText(blk.code_snippet)}</textarea>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" data-close-modal class="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">Cancelar</button>
              <button type="submit" ${state.saving ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
                ${state.saving ? 'Salvando...' : state.editingProjectId ? 'Salvar alterações' : 'Publicar Projeto'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderChallengeModal() {
    if (!state.showChallengeModal) return '';
    return `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" data-modal-backdrop="challenge">
        <div class="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-lg font-extrabold text-slate-900">Propor Desafio Real</h3>
            <button type="button" data-close-modal class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">✕</button>
          </div>

          <form id="tech-challenge-form" class="space-y-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Título do desafio *</label>
              <input name="title" required placeholder="Ex.: Ferramenta de legendas automáticas para aulas" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Dor real / Problema *</label>
              <textarea name="problem_statement" required rows="3" placeholder="Descreva qual problema real precisa ser resolvido." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Quem se beneficia? *</label>
                <input name="beneficiary" required placeholder="Ex.: Professores e alunos" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Dificuldade</label>
                <select name="difficulty" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white">
                  ${DIFFICULTIES.map((d) => `<option value="${d}" ${d === 'Intermediário' ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" data-close-modal class="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">Cancelar</button>
              <button type="submit" ${state.saving ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
                ${state.saving ? 'Salvando...' : 'Publicar Desafio'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderSubmissionModal() {
    if (!state.submittingChallengeId) return '';
    const ch = state.challenges.find((c) => c.id === state.submittingChallengeId);
    if (!ch) return '';
    const user = getUser();
    const myProjects = state.projects.filter((p) => user?.id && p.author_id === user.id);

    return `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" data-modal-backdrop="submission">
        <div class="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-lg font-extrabold text-slate-900">Enviar Solução para Desafio</h3>
              <p class="text-xs text-slate-500 mt-0.5">${escapeText(ch.title)}</p>
            </div>
            <button type="button" data-close-modal class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0">✕</button>
          </div>

          <form id="tech-submission-form" class="space-y-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Título da sua solução *</label>
              <input name="title" required placeholder="Ex.: Protótipo de legenda offline com Whisper" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Como resolve o problema? *</label>
              <textarea name="description" required rows="3" placeholder="Explique sua abordagem técnica e o que já está funcionando." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            ${
              myProjects.length > 0
                ? `<div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Vincular a um projeto seu do Raio-X Vivo (opcional)</label>
                    <select name="project_id" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white">
                      <option value="">Nenhum projeto vinculado</option>
                      ${myProjects
                        .map((p) => `<option value="${escapeText(p.id)}">${escapeText(p.title)}</option>`)
                        .join('')}
                    </select>
                  </div>`
                : ''
            }

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Link do GitHub (opcional)</label>
                <input name="repo_url" type="url" placeholder="https://github.com/..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Link da Demo (opcional)</label>
                <input name="demo_url" type="url" placeholder="https://..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" data-close-modal class="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">Cancelar</button>
              <button type="submit" ${state.saving ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
                ${state.saving ? 'Enviando...' : 'Publicar Solução'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function render() {
    teardownLab();
    updateHeaderSearchPlaceholder(true);

    const filteredProjects = getFilteredProjects();

    stage.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <!-- Banner Azul-Gelo -->
        <section class="tech-hero-banner rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-0">
            <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border border-[#BFDBFE] shadow-sm flex items-center justify-center text-blue-600 shrink-0">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24">
                <rect x="7" y="7" width="10" height="10" rx="2"/>
                <path stroke-linecap="round" d="M9 3v4m6-4v4M9 17v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4"/>
              </svg>
            </div>
            <div class="min-w-0">
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Mundo Tecnologia</h1>
              <p class="text-xs sm:text-sm text-slate-600 mt-0.5">
                Projetos reais, laboratórios interativos e arquitetura transparente com a LumeAI.
              </p>
            </div>
          </div>

          <button
            type="button"
            id="tech-publish-project-btn"
            class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer shrink-0"
          >+ Publicar Projeto</button>
        </section>

        <!-- 3 Abas Horizontais -->
        <div class="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
          <button
            type="button"
            data-tech-tab="projetos"
            class="pb-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              state.tab === 'projetos'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }"
          >Projetos (${state.projects.length})</button>
          <button
            type="button"
            data-tech-tab="lab"
            class="pb-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              state.tab === 'lab'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }"
          >Laboratório (2)</button>
          <button
            type="button"
            data-tech-tab="desafios"
            class="pb-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              state.tab === 'desafios'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }"
          >Desafios Reais (${state.challenges.length})</button>
        </div>

        <!-- Conteúdo da Aba Ativa -->
        ${
          state.tab === 'projetos'
            ? `
              <div class="space-y-5">
                <div class="flex flex-wrap items-center gap-2">
                  ${AREAS.map(
                    (area) => `
                      <button
                        type="button"
                        data-tech-area="${escapeText(area)}"
                        class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          state.selectedArea === area
                            ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }"
                      >${escapeText(area)}</button>
                    `
                  ).join('')}
                </div>

                ${
                  filteredProjects.length === 0
                    ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-1">
                        <div class="text-sm font-semibold text-slate-800">Nenhum projeto encontrado</div>
                        <div class="text-xs text-slate-500">Tente outro filtro ou publique o primeiro projeto desta área.</div>
                      </div>`
                    : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        ${filteredProjects.map((p, idx) => renderProjectCard(p, idx)).join('')}
                      </div>`
                }
              </div>
            `
            : state.tab === 'lab'
            ? `<div id="tech-labs-root"></div>`
            : renderChallengesTab()
        }
      </div>

      ${renderProjectModal()}
      ${renderChallengeModal()}
      ${renderSubmissionModal()}
    `;

    if (state.tab === 'lab') {
      const labRoot = stage.querySelector('#tech-labs-root');
      if (labRoot && !getUser()) {
        labRoot.innerHTML = `
          <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-8 text-center max-w-lg mx-auto my-6 space-y-3">
            <div class="text-2xl">🔒</div>
            <h3 class="text-base font-bold text-slate-900">Laboratório exclusivo para membros</h3>
            <p class="text-sm text-slate-600">
              Crie sua conta gratuita na EloLume para experimentar circuitos lógicos, algoritmos e explicações com a LumeAI.
            </p>
            <div class="pt-2 flex items-center justify-center gap-2">
              <button type="button" data-tech-auth-signup class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer">
                Criar conta gratuita
              </button>
              <button type="button" data-tech-tab="projetos" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer">
                ← Voltar aos Projetos
              </button>
            </div>
          </div>
        `;
      } else if (labRoot) {
        state.labCleanup = mountTechLabs({
          container: labRoot,
          initialLab: state.activeLab,
          signal,
          onExit: () => {
            state.tab = 'projetos';
            window.history.replaceState({}, '', '/tecnologia');
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        });
      }
    }
  }

  window.addEventListener(
    'popstate',
    () => {
      if (window.location.pathname !== '/tecnologia') return;
      const qp = getQueryParams();
      if (qp.view === 'xray') return;
      const nextTab = ['projetos', 'lab', 'desafios'].includes(qp.tab) ? qp.tab : 'projetos';
      const nextLab = qp.lab === 'sort' ? 'sort' : 'logic';
      if (state.tab !== nextTab || state.activeLab !== nextLab) {
        state.tab = nextTab;
        state.activeLab = nextLab;
        render();
      }
    },
    { signal }
  );

  document.addEventListener(
    'input',
    (e) => {
      if (e.target && e.target.id === 'global-search-input' && !state.xrayCleanup) {
        state.searchQuery = e.target.value;
        render();
      }
    },
    { signal }
  );

  stage.addEventListener(
    'input',
    (e) => {
      const projField = e.target.getAttribute('data-project-field');
      if (projField && projField in state.projectDraft) {
        state.projectDraft[projField] = e.target.value;
        return;
      }
      const idxAttr = e.target.getAttribute('data-blk-idx');
      const field = e.target.getAttribute('data-blk-field');
      if (idxAttr !== null && field) {
        const idx = Number(idxAttr);
        if (state.draftBlocks[idx]) {
          state.draftBlocks[idx][field] = e.target.value;
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'change',
    async (e) => {
      const projField = e.target.getAttribute('data-project-field');
      if (projField && projField in state.projectDraft) {
        state.projectDraft[projField] = e.target.value;
        return;
      }
      const statusSel = e.target.closest('[data-challenge-status-select]');
      if (statusSel) {
        const id = statusSel.getAttribute('data-challenge-status-select');
        const nextStatus = statusSel.value;
        try {
          const updated = await db.updateTechChallenge(id, { status: nextStatus });
          state.challenges = state.challenges.map((c) => (c.id === id ? updated : c));
          cachedChallenges = state.challenges;
          showToast('Status do desafio atualizado!', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao atualizar desafio.', 'error');
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'click',
    async (e) => {
      const menuToggle = e.target.closest('[data-tech-card-menu]');
      if (menuToggle) {
        e.stopPropagation();
        const id = menuToggle.getAttribute('data-tech-card-menu');
        state.openCardMenuId = state.openCardMenuId === id ? null : id;
        render();
        return;
      }

      if (state.openCardMenuId && !e.target.closest('[data-tech-delete-project]') && !e.target.closest('[data-tech-edit-project]')) {
        state.openCardMenuId = null;
        render();
      }

      if (e.target.closest('[data-close-modal]') || e.target.hasAttribute('data-modal-backdrop')) {
        state.showProjectModal = false;
        state.showChallengeModal = false;
        state.submittingChallengeId = null;
        state.editingProjectId = null;
        render();
        return;
      }

      if (e.target.closest('[data-tech-auth-signup]')) {
        openAuthModal('signup');
        return;
      }

      const tabBtn = e.target.closest('[data-tech-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.getAttribute('data-tech-tab');
        if (nextTab === 'lab' && !getUser()) {
          showToast('Crie sua conta gratuita ou entre na EloLume para usar o Laboratório Interativo.', 'info');
          openAuthModal('signup');
          return;
        }
        state.tab = nextTab;
        const nextUrl =
          nextTab === 'lab'
            ? `/tecnologia?tab=lab&lab=${state.activeLab}`
            : nextTab === 'desafios'
            ? '/tecnologia?tab=desafios'
            : '/tecnologia';
        if (window.location.pathname + window.location.search !== nextUrl) {
          window.history.pushState({}, '', nextUrl);
        }
        render();
        return;
      }

      const areaBtn = e.target.closest('[data-tech-area]');
      if (areaBtn) {
        state.selectedArea = areaBtn.getAttribute('data-tech-area');
        render();
        return;
      }

      if (e.target.closest('#tech-publish-project-btn')) {
        if (!getUser()) {
          showToast('Entre na sua conta para publicar um projeto.', 'info');
          openAuthModal('login');
          return;
        }
        state.editingProjectId = null;
        state.projectDraft = {
          title: '',
          area: 'Sistemas',
          stack: '',
          summary: '',
          repo_url: '',
          demo_url: '',
        };
        state.draftBlocks = defaultProjectBlocksDraft();
        state.showProjectModal = true;
        render();
        return;
      }

      if (e.target.closest('#tech-new-challenge-btn')) {
        if (!getUser()) {
          showToast('Entre na sua conta para propor um desafio real.', 'info');
          openAuthModal('login');
          return;
        }
        state.showChallengeModal = true;
        render();
        return;
      }

      const editProjBtn = e.target.closest('[data-tech-edit-project]');
      if (editProjBtn) {
        const id = editProjBtn.getAttribute('data-tech-edit-project');
        const proj = state.projects.find((p) => p.id === id);
        state.openCardMenuId = null;
        if (proj) {
          state.editingProjectId = proj.id;
          state.projectDraft = {
            title: proj.title || '',
            area: proj.area || 'Sistemas',
            stack: Array.isArray(proj.stack) ? proj.stack.join(', ') : '',
            summary: proj.summary || '',
            repo_url: proj.repo_url || '',
            demo_url: proj.demo_url || '',
          };
          const normalized = normalizeBlocks(proj);
          state.draftBlocks = normalized.map((b) => ({
            title: b.title || '',
            subtitle: b.subtitle || '',
            what_it_does: b.what_it_does || '',
            why_it_exists: b.why_it_exists || '',
            what_breaks: b.what_breaks || '',
            code_snippet: b.code_snippet || '',
          }));
          state.showProjectModal = true;
          render();
        }
        return;
      }

      if (e.target.closest('#tech-ai-draft-blocks-btn')) {
        if (state.generatingBlocks) return;
        const title = state.projectDraft.title.trim();
        const summary = state.projectDraft.summary.trim();
        if (!title || !summary) {
          showToast('Preencha pelo menos o Título e o Resumo antes de gerar os blocos com a LumeAI.', 'info');
          return;
        }
        let token = '';
        try {
          const session = await getSession();
          token = session?.access_token || '';
        } catch {
          token = '';
        }
        if (!token) {
          showToast('Entre na sua conta para usar a LumeAI.', 'info');
          openAuthModal('login');
          return;
        }
        state.generatingBlocks = true;
        render();
        try {
          const prompt = [
            `Gere exatamente um array JSON válido (sem texto antes nem depois) com 3 blocos de arquitetura para o projeto "${title.slice(0, 120)}" (área: ${state.projectDraft.area}, stack: ${state.projectDraft.stack.slice(0, 120)}).`,
            `Resumo: ${summary.slice(0, 350)}`,
            `Cada item do array deve ter as chaves: "title", "subtitle", "what_it_does", "why_it_exists", "what_breaks", "code_snippet" (todos em português do Brasil, didáticos e concisos).`,
          ].join('\n');
          const resp = await fetch('/api/lumi', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              message: prompt.slice(0, 1900),
              context: { world: 'tecnologia-draft' },
              history: [],
            }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) throw new Error(data?.error || 'Não foi possível gerar os blocos agora.');
          const raw = String(data.reply || '').trim();
          const match = raw.match(/\[[\s\S]*\]/);
          if (!match) throw new Error('A LumeAI não retornou o formato esperado. Tente novamente.');
          const parsed = JSON.parse(match[0]);
          if (!Array.isArray(parsed) || parsed.length === 0) {
            throw new Error('Nenhum bloco foi gerado. Tente novamente.');
          }
          state.draftBlocks = parsed.slice(0, 4).map((b, i) => ({
            title: String(b?.title || `Bloco ${i + 1}`).trim(),
            subtitle: String(b?.subtitle || '').trim(),
            what_it_does: String(b?.what_it_does || '').trim(),
            why_it_exists: String(b?.why_it_exists || '').trim(),
            what_breaks: String(b?.what_breaks || '').trim(),
            code_snippet: String(b?.code_snippet || '').trim(),
          }));
          showToast('Rascunho dos blocos gerado pela LumeAI! Revise e publique.', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao gerar blocos com a LumeAI.', 'error');
        } finally {
          state.generatingBlocks = false;
          render();
        }
        return;
      }

      if (e.target.closest('#tech-add-block-btn')) {
        state.draftBlocks.push({
          title: `Bloco ${state.draftBlocks.length + 1}`,
          subtitle: '',
          what_it_does: '',
          why_it_exists: '',
          what_breaks: '',
          code_snippet: '',
        });
        render();
        return;
      }

      const rmBlk = e.target.closest('[data-remove-draft-block]');
      if (rmBlk) {
        const idx = Number(rmBlk.getAttribute('data-remove-draft-block'));
        if (state.draftBlocks.length > 1) {
          state.draftBlocks.splice(idx, 1);
          render();
        }
        return;
      }

      const xrayBtn = e.target.closest('[data-tech-open-xray]');
      if (xrayBtn) {
        const id = xrayBtn.getAttribute('data-tech-open-xray');
        const proj = state.projects.find((p) => p.id === id);
        if (proj) openXray(proj, true);
        return;
      }

      const labBtn = e.target.closest('[data-tech-open-lab]');
      if (labBtn) {
        if (!getUser()) {
          showToast('Crie sua conta gratuita ou entre na EloLume para usar o Laboratório Interativo.', 'info');
          openAuthModal('signup');
          return;
        }
        const url = labBtn.getAttribute('data-tech-open-lab') || '';
        const nextLab = url.includes('lab=sort') ? 'sort' : 'logic';
        state.tab = 'lab';
        state.activeLab = nextLab;
        window.history.pushState({}, '', `/tecnologia?tab=lab&lab=${nextLab}`);
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const delProjBtn = e.target.closest('[data-tech-delete-project]');
      if (delProjBtn) {
        const id = delProjBtn.getAttribute('data-tech-delete-project');
        state.openCardMenuId = null;
        if (!(await elolumeConfirm('Excluir este projeto do Mundo Tecnologia?', { title: 'Excluir projeto', confirmLabel: 'Excluir', danger: true }))) {
          render();
          return;
        }
        try {
          await db.deleteTechProject(id);
          state.projects = state.projects.filter((p) => p.id !== id);
          cachedProjects = state.projects;
          showToast('Projeto excluído.', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir projeto.', 'error');
        }
        return;
      }

      const toggleSubsBtn = e.target.closest('[data-challenge-toggle-subs]');
      if (toggleSubsBtn) {
        const chId = toggleSubsBtn.getAttribute('data-challenge-toggle-subs');
        state.expandedChallengeId = state.expandedChallengeId === chId ? null : chId;
        render();
        return;
      }

      const openSubBtn = e.target.closest('[data-challenge-submit-open]');
      if (openSubBtn) {
        if (!getUser()) {
          showToast('Entre na sua conta para enviar uma solução.', 'info');
          openAuthModal('login');
          return;
        }
        state.submittingChallengeId = openSubBtn.getAttribute('data-challenge-submit-open');
        render();
        return;
      }

      const delSubBtn = e.target.closest('[data-submission-delete]');
      if (delSubBtn) {
        const subId = delSubBtn.getAttribute('data-submission-delete');
        if (!(await elolumeConfirm('Excluir esta solução enviada?', { title: 'Excluir solução', confirmLabel: 'Excluir', danger: true }))) return;
        try {
          await db.deleteTechChallengeSubmission(subId);
          state.submissions = state.submissions.filter((s) => s.id !== subId);
          cachedSubmissions = state.submissions;
          showToast('Solução excluída.', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir solução.', 'error');
        }
        return;
      }

      const delChBtn = e.target.closest('[data-challenge-delete]');
      if (delChBtn) {
        const id = delChBtn.getAttribute('data-challenge-delete');
        if (!(await elolumeConfirm('Excluir este desafio real?', { title: 'Excluir desafio', confirmLabel: 'Excluir', danger: true }))) return;
        try {
          await db.deleteTechChallenge(id);
          state.challenges = state.challenges.filter((c) => c.id !== id);
          cachedChallenges = state.challenges;
          showToast('Desafio excluído.', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir desafio.', 'error');
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id === 'tech-project-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) return;
        const fd = new FormData(e.target);
        const title = String(fd.get('title') || '').trim();
        const summary = String(fd.get('summary') || '').trim();
        const area = String(fd.get('area') || 'Sistemas').trim();
        const stack = String(fd.get('stack') || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const rawRepo = String(fd.get('repo_url') || '').trim();
        const rawDemo = String(fd.get('demo_url') || '').trim();
        const repoUrl = rawRepo ? sanitizeSafeUrl(rawRepo) : null;
        const demoUrl = rawDemo ? sanitizeSafeUrl(rawDemo, { allowRelativeTech: true }) : null;
        if (rawRepo && !repoUrl) {
          showToast('O link do GitHub precisa começar com https:// ou http://.', 'error');
          return;
        }
        if (rawDemo && !demoUrl) {
          showToast('O link de Demo precisa começar com https:// ou http://.', 'error');
          return;
        }

        const blocks = state.draftBlocks
          .map((b, idx) => ({
            id: `bloco-${idx + 1}`,
            step: idx + 1,
            title: String(b.title || `Bloco ${idx + 1}`).trim(),
            subtitle: String(b.subtitle || 'Componente do projeto').trim(),
            icon: idx === 0 ? 'code' : idx === 1 ? 'api' : idx === 2 ? 'database' : 'ai',
            code_title: `${String(b.title || `Bloco ${idx + 1}`).trim()} — Trecho principal`,
            code_lang: 'JavaScript',
            code_snippet: String(b.code_snippet || '// Sem trecho de código informado.').trim(),
            what_it_does: String(b.what_it_does || 'Responsável por esta etapa do fluxo.').trim(),
            why_it_exists: String(b.why_it_exists || 'Organiza a arquitetura de forma modular.').trim(),
            what_breaks: String(b.what_breaks || 'O fluxo principal deixa de funcionar corretamente.').trim(),
            editorial_topic: area,
          }))
          .filter((b) => b.title);

        state.saving = true;
        render();
        try {
          if (state.editingProjectId) {
            const updated = await db.updateTechProject(state.editingProjectId, {
              title,
              summary,
              area,
              stack,
              repo_url: repoUrl,
              demo_url: demoUrl,
              architecture_blocks: blocks,
            });
            state.projects = state.projects.map((p) => (p.id === state.editingProjectId ? updated : p));
            cachedProjects = state.projects;
            state.editingProjectId = null;
            state.showProjectModal = false;
            showToast('Projeto atualizado!', 'success');
          } else {
            const created = await db.createTechProject({
              authorId: user.id,
              title,
              summary,
              area,
              stack,
              repoUrl,
              demoUrl,
              architectureBlocks: blocks,
              status: 'published',
            });
            state.projects = [created, ...state.projects];
            cachedProjects = state.projects;
            state.showProjectModal = false;
            state.tab = 'projetos';
            showToast('Projeto publicado no Mundo Tecnologia!', 'success');
          }
        } catch (err) {
          showToast(err?.message || 'Erro ao publicar projeto.', 'error');
        } finally {
          state.saving = false;
          render();
        }
        return;
      }

      if (e.target.id === 'tech-submission-form') {
        e.preventDefault();
        const user = getUser();
        if (!user || !state.submittingChallengeId) return;
        const fd = new FormData(e.target);
        const rawRepo = String(fd.get('repo_url') || '').trim();
        const rawDemo = String(fd.get('demo_url') || '').trim();
        const repoUrl = rawRepo ? sanitizeSafeUrl(rawRepo) : null;
        const demoUrl = rawDemo ? sanitizeSafeUrl(rawDemo) : null;
        if (rawRepo && !repoUrl) {
          showToast('O link do GitHub precisa começar com https:// ou http://.', 'error');
          return;
        }
        if (rawDemo && !demoUrl) {
          showToast('O link da Demo precisa começar com https:// ou http://.', 'error');
          return;
        }

        const targetChallengeId = state.submittingChallengeId;
        state.saving = true;
        render();
        try {
          const created = await db.createTechChallengeSubmission({
            challengeId: targetChallengeId,
            authorId: user.id,
            projectId: String(fd.get('project_id') || '').trim() || null,
            title: String(fd.get('title') || '').trim(),
            description: String(fd.get('description') || '').trim(),
            repoUrl,
            demoUrl,
          });
          state.submissions = [created, ...state.submissions];
          cachedSubmissions = state.submissions;
          state.submittingChallengeId = null;
          state.expandedChallengeId = targetChallengeId;
          showToast('Solução enviada com sucesso!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao enviar solução.', 'error');
        } finally {
          state.saving = false;
          render();
        }
        return;
      }

      if (e.target.id === 'tech-challenge-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) return;
        const fd = new FormData(e.target);
        state.saving = true;
        render();
        try {
          const created = await db.createTechChallenge({
            authorId: user.id,
            title: String(fd.get('title') || '').trim(),
            problemStatement: String(fd.get('problem_statement') || '').trim(),
            beneficiary: String(fd.get('beneficiary') || '').trim(),
            difficulty: String(fd.get('difficulty') || 'Intermediário'),
            status: 'Aberto',
          });
          state.challenges = [created, ...state.challenges];
          cachedChallenges = state.challenges;
          state.showChallengeModal = false;
          state.tab = 'desafios';
          showToast('Desafio real publicado!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao publicar desafio.', 'error');
        } finally {
          state.saving = false;
          render();
        }
      }
    },
    { signal }
  );

  // Renderiza imediatamente (zero flash de "Carregando...") e sincroniza com o Supabase em segundo plano
  render();
  syncDataInBackground();

  return () => {
    controller.abort();
    teardownXray();
    teardownLab();
    updateHeaderSearchPlaceholder(false);
  };
}
