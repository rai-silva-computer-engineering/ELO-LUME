import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { getSession } from '../services/auth.js';
import { supabase } from '../services/supabase.js';

const TRACKS = [
  {
    id: 'computacao',
    title: 'Fundamentos da Computação',
    area: 'Engenharia & Tech',
    nodes: [
      {
        id: 'binario',
        step: 'Base 01',
        title: 'Bits, Binário e Eletricidade',
        prereqId: null,
        summary:
          'Antes de existir código, existe tensão elétrica ligada (1) ou desligada (0). Tudo no computador — textos, fotos, áudios e jogos — nasce da combinação organizada de bits.',
        example:
          'Com 8 bits (1 byte) você representa 256 estados diferentes (0 a 255), o suficiente para codificar letras e símbolos na tabela ASCII.',
        keywords: ['bit', '0', '1', 'eletricidade', 'ligado', 'desligado', 'tensão', 'binário', 'byte'],
        links: {
          bookLabel: 'Biblioteca Viva (Editorial)',
          bookRoute: '/editorial',
          labLabel: 'Laboratório Meio-Somador',
          labRoute: '/tecnologia',
          socialTopic: 'Bits, Binário e Eletricidade',
        },
      },
      {
        id: 'portas',
        step: 'Nó 02',
        title: 'Portas Lógicas (AND, OR, XOR)',
        prereqId: 'binario',
        summary:
          'Portas lógicas são pequenos circuitos feitos de transistores que tomam decisões simples com 0 e 1. Combinando AND e XOR você já constrói um somador real em hardware.',
        example:
          'Na porta XOR (ou exclusivo), a saída só é 1 quando as duas entradas são diferentes — exatamente a regra da soma binária sem vai-um.',
        keywords: ['porta', 'and', 'or', 'xor', 'transistor', 'circuito', 'entrada', 'saída', 'decisão', 'somar'],
        links: {
          bookLabel: 'Obras de Sistemas Digitais',
          bookRoute: '/editorial',
          labLabel: 'Testar Meio-Somador',
          labRoute: '/tecnologia',
          socialTopic: 'Portas Lógicas (AND, OR, XOR)',
        },
      },
      {
        id: 'cpu',
        step: 'Nó 03',
        title: 'Ciclo da CPU (Busca → Decodifica → Executa)',
        prereqId: 'portas',
        summary:
          'O processador é um maestro ultrarrápido que repete 3 passos bilhões de vezes por segundo: busca uma instrução na memória, decodifica o que fazer e executa na ULA.',
        example:
          'Cada vez que você aperta uma tecla ou move o mouse, a CPU executa milhares desses ciclos em frações de milissegundo.',
        keywords: ['cpu', 'processador', 'busca', 'decodifica', 'executa', 'memória', 'instrução', 'ula', 'ciclo'],
        links: {
          bookLabel: 'Arquitetura na Biblioteca Viva',
          bookRoute: '/editorial',
          labLabel: 'Raio-X Vivo (Tecnologia)',
          labRoute: '/tecnologia',
          socialTopic: 'Ciclo da CPU',
        },
      },
      {
        id: 'algoritmos',
        step: 'Nó 04',
        title: 'Algoritmos & Complexidade',
        prereqId: 'cpu',
        summary:
          'Um algoritmo é a receita lógica que a CPU executa. Saber medir quantos passos ele gasta (Big-O) é o que separa um sistema ágil de um sistema que trava quando cresce.',
        example:
          'Buscar um nome em 1 milhão de registros leva até 1.000.000 passos na busca linear, mas no máximo 20 passos na busca binária.',
        keywords: ['algoritmo', 'passos', 'big-o', 'busca', 'eficiência', 'complexidade', 'rápido', 'binária'],
        links: {
          bookLabel: 'Leituras de Lógica e Código',
          bookRoute: '/editorial',
          labLabel: 'Laboratório Merge Sort',
          labRoute: '/tecnologia',
          socialTopic: 'Algoritmos e Complexidade',
        },
      },
    ],
  },
  {
    id: 'matematica',
    title: 'Matemática pela Raiz',
    area: 'Exatas & ENEM',
    nodes: [
      {
        id: 'funcoes',
        step: 'Base 01',
        title: 'Funções como Máquinas de Transformação',
        prereqId: null,
        summary:
          'Esqueça "f(x)" decorado: uma função é uma regra confiável que recebe uma entrada e devolve uma única saída previsível.',
        example:
          'O preço de uma corrida em função dos quilômetros rodados é uma função do 1º grau: taxa fixa + valor por quilômetro.',
        keywords: ['entrada', 'saída', 'regra', 'máquina', 'relação', 'variável', 'única', 'função'],
        links: {
          bookLabel: 'Exatas na Biblioteca Viva',
          bookRoute: '/editorial',
          labLabel: 'Explorar Tecnologia',
          labRoute: '/tecnologia',
          socialTopic: 'Funções pela Raiz',
        },
      },
      {
        id: 'limites',
        step: 'Nó 02',
        title: 'Limites: Aproximação sem Pulo',
        prereqId: 'funcoes',
        summary:
          'O limite descreve para qual valor uma função está caminhando quando você se aproxima cada vez mais de um ponto — mesmo antes de encostar nele.',
        example:
          'É a ideia de dar zoom infinito numa curva até ela parecer uma linha reta suave.',
        keywords: ['aproximação', 'aproxima', 'tendência', 'ponto', 'curva', 'infinito', 'limite', 'valor'],
        links: {
          bookLabel: 'Biblioteca Viva (Exatas)',
          bookRoute: '/editorial',
          labLabel: 'Raio-X Vivo',
          labRoute: '/tecnologia',
          socialTopic: 'Limites em Cálculo',
        },
      },
      {
        id: 'derivadas',
        step: 'Nó 03',
        title: 'Derivada: A Velocidade Instantânea',
        prereqId: 'limites',
        summary:
          'A derivada mede o quão rápido algo está mudando exatamente naquele instante — geometricamente, é a inclinação da curva num único ponto.',
        example:
          'O velocímetro do carro mostra a derivada da distância em relação ao tempo naquele exato segundo.',
        keywords: ['taxa', 'variação', 'velocidade', 'inclinação', 'curva', 'mudança', 'instante', 'ponto'],
        links: {
          bookLabel: 'Biblioteca Viva (Cálculo)',
          bookRoute: '/editorial',
          labLabel: 'Projetos em Tecnologia',
          labRoute: '/tecnologia',
          socialTopic: 'Derivadas na Prática',
        },
      },
    ],
  },
  {
    id: 'metodos',
    title: 'Como Aprender Qualquer Coisa',
    area: 'Estudo & Foco',
    nodes: [
      {
        id: 'ativo',
        step: 'Base 01',
        title: 'Recordação Ativa vs. Leitura Passiva',
        prereqId: null,
        summary:
          'Grifar e reler dá sensação de familiaridade, mas não fixa. O cérebro fortalece a memória quando você fecha o material e tenta explicar ou puxar a resposta sozinho.',
        example:
          'Depois de ler 2 páginas, feche o livro e anote 3 ideias-chave de cabeça em um cartão no Caderno Vivo.',
        keywords: ['memória', 'ativo', 'ativa', 'lembrar', 'explicar', 'cabeça', 'passiva', 'puxar', 'prática'],
        links: {
          bookLabel: 'Explorar Biblioteca Viva',
          bookRoute: '/editorial',
          labLabel: 'Ver Laboratórios',
          labRoute: '/tecnologia',
          socialTopic: 'Recordação Ativa',
        },
      },
      {
        id: 'espacada',
        step: 'Nó 02',
        title: 'Revisão Espaçada (1 · 7 · 30 dias)',
        prereqId: 'ativo',
        summary:
          'Revisar na hora certa — pouco antes de esquecer — multiplica a retenção gastando menos tempo total de estudo do que virar a noite antes da prova.',
        example:
          'Use a aba Caderno & Revisão para revisar seus cartões em 1 dia, 7 dias e 30 dias.',
        keywords: ['revisão', 'espaçada', 'tempo', 'esquecer', 'dias', 'retenção', 'cartões', 'intervalo'],
        links: {
          bookLabel: 'Obras na Biblioteca Viva',
          bookRoute: '/editorial',
          labLabel: 'Mundo Tecnologia',
          labRoute: '/tecnologia',
          socialTopic: 'Revisão Espaçada',
        },
      },
    ],
  },
];

const DEFAULT_ROOMS = [
  {
    id: 'seed-1',
    title: 'Engenharia pela Raiz · Portas Lógicas',
    topic: 'Foco 25/5 · Conectado ao Raio-X Vivo',
    focus_minutes: 25,
    creator_name: 'EloLume',
    isSeed: true,
  },
  {
    id: 'seed-2',
    title: 'Exatas sem Decorar · Funções e Derivadas',
    topic: 'Revisão Feynman · Aberto para todos',
    focus_minutes: 25,
    creator_name: 'EloLume',
    isSeed: true,
  },
];

function ensureEduStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('elolume-edu-style')) return;
  const style = document.createElement('style');
  style.id = 'elolume-edu-style';
  style.textContent = `
    @keyframes elolumeEduPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.34); }
      50% { box-shadow: 0 0 0 7px rgba(16, 185, 129, 0); }
    }
    .elolume-edu-node-active {
      animation: elolumeEduPulse 2.4s ease-in-out infinite;
    }
    @keyframes elolumeEduTrace {
      0% { stroke-dashoffset: 48; }
      100% { stroke-dashoffset: 0; }
    }
    .elolume-edu-trace-flow {
      stroke-dasharray: 6 6;
      animation: elolumeEduTrace 1.8s linear infinite;
    }
  `;
  document.head.appendChild(style);
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Number(totalSeconds) || 0);
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${m}:${rem}`;
}

function formatNextReviewLabel(isoDate) {
  if (!isoDate) return 'Hoje';
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return 'Hoje';
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Revisar hoje';
  if (diffDays === 1) return 'Em 1 dia';
  return `Em ${diffDays} dias`;
}

export function mount(stageElement, context = {}) {
  ensureEduStyles();

  const store = context?.store;
  const controller = new AbortController();
  const { signal } = controller;

  const state = {
    activeTab: 'mapa', // 'mapa' | 'caderno' | 'salas'
    trackId: 'computacao',
    selectedNodeId: 'binario',
    masteredMap: {}, // { `${trackId}:${nodeId}`: true }
    feynmanText: '',
    feynmanLoading: false,
    feynmanFeedback: null,
    // Caderno Vivo (Supabase)
    flashcards: [],
    loadingCloud: false,
    savingCard: false,
    newFront: '',
    newBack: '',
    flippedIds: new Set(),
    // Salas de Foco
    rooms: [],
    creatingRoom: false,
    newRoomTitle: '',
    newRoomTopic: '',
    pomodoroSeconds: 25 * 60,
    pomodoroRunning: false,
    pomodoroGoal: 'Dominar o nó selecionado e validar no Modo Feynman',
    pomodoroInterval: null,
  };

  function getUser() {
    return store?.getState ? store.getState().user : null;
  }

  function getProfile() {
    return store?.getState ? store.getState().profile : null;
  }

  function getTrack() {
    return TRACKS.find((t) => t.id === state.trackId) || TRACKS[0];
  }

  function getSelectedNode() {
    const track = getTrack();
    return track.nodes.find((n) => n.id === state.selectedNodeId) || track.nodes[0];
  }

  function isMastered(trackId, nodeId) {
    return Boolean(state.masteredMap[`${trackId}:${nodeId}`]);
  }

  async function loadCloudData() {
    const user = getUser();
    if (!supabase) return;

    state.loadingCloud = true;
    try {
      const roomsPromise = supabase
        .from('edu_study_rooms')
        .select('id, creator_id, creator_name, title, topic, focus_minutes, created_at')
        .order('created_at', { ascending: false })
        .limit(12);

      if (!user) {
        const { data: roomsData } = await roomsPromise;
        if (signal.aborted) return;
        state.rooms = Array.isArray(roomsData) ? roomsData : [];
        state.masteredMap = {};
        state.flashcards = [];
        return;
      }

      const [progressRes, cardsRes, roomsRes] = await Promise.all([
        supabase
          .from('edu_node_progress')
          .select('track_id, node_id, mastered')
          .eq('user_id', user.id),
        supabase
          .from('edu_flashcards')
          .select('id, track_title, front, back, interval_days, next_review_at, created_at')
          .eq('user_id', user.id)
          .order('next_review_at', { ascending: true }),
        roomsPromise,
      ]);

      if (signal.aborted) return;

      const nextMap = {};
      if (Array.isArray(progressRes.data)) {
        progressRes.data.forEach((row) => {
          if (row.mastered) nextMap[`${row.track_id}:${row.node_id}`] = true;
        });
      }
      state.masteredMap = nextMap;
      state.flashcards = Array.isArray(cardsRes.data) ? cardsRes.data : [];
      state.rooms = Array.isArray(roomsRes.data) ? roomsRes.data : [];
    } catch {
      // Silencioso caso o SQL ainda não tenha sido executado no Supabase
    } finally {
      if (!signal.aborted) {
        state.loadingCloud = false;
        render();
      }
    }
  }

  async function saveNodeMastery(trackId, nodeId, answer, feedbackMsg) {
    const user = getUser();
    state.masteredMap[`${trackId}:${nodeId}`] = true;
    if (!user || !supabase) return;
    try {
      await supabase.from('edu_node_progress').upsert(
        {
          user_id: user.id,
          track_id: trackId,
          node_id: nodeId,
          mastered: true,
          feynman_answer: answer,
          feynman_feedback: feedbackMsg,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,track_id,node_id' }
      );
    } catch {
      // Mantém o estado em memória mesmo se o SQL ainda não foi aplicado
    }
  }

  async function evaluateFeynman() {
    const user = getUser();
    if (!user) {
      openAuthModal('signup');
      return;
    }

    const track = getTrack();
    const node = getSelectedNode();
    const text = String(state.feynmanText || '').trim();

    if (text.length < 20) {
      state.feynmanFeedback = {
        ok: false,
        title: 'Desenvolva um pouquinho mais',
        msg: 'Escreva pelo menos 1 frase completa explicando a ideia com as suas palavras, como se estivesse ensinando um amigo.',
      };
      render();
      return;
    }

    state.feynmanLoading = true;
    state.feynmanFeedback = null;
    render();

    try {
      const session = await getSession();
      const token = session?.access_token;

      if (token) {
        const prompt = [
          `Você é a LumeAI avaliando um aluno no Modo Feynman do Mundo Educação da EloLume.`,
          `Conceito: "${node.title}" (${track.title}).`,
          `Resumo de referência: ${node.summary}`,
          `Explicação do aluno: "${text}"`,
          `Responda em português brasileiro, direto e acolhedor, em no máximo 3 frases curtas.`,
          `Comece a resposta EXATAMENTE com "[DOMINADO]" se o aluno demonstrou entender a ideia central com as próprias palavras, ou com "[REVISAR]" se houver erro conceitual ou lacuna importante (explicando qual ponto ajustar sem dar resposta pronta).`,
        ].join('\n');

        const res = await fetch('/api/lumi', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: prompt,
            history: [],
            context: {
              world: 'educacao',
              userName: getProfile()?.full_name || null,
            },
          }),
        });

        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          const rawReply = String(data?.reply || data?.text || '').trim();
          if (rawReply) {
            const approved = rawReply.toUpperCase().includes('[DOMINADO]');
            const cleanMsg = rawReply.replace(/\[(DOMINADO|REVISAR)\]\s*/gi, '').trim();
            state.feynmanFeedback = {
              ok: approved,
              title: approved
                ? 'Domínio confirmado pela LumeAI! ✓ Selo liberado'
                : 'Boa tentativa — ajuste um detalhe para destravar',
              msg: cleanMsg,
            };
            if (approved) {
              await saveNodeMastery(track.id, node.id, text, cleanMsg);
              showToast('Nó marcado como Dominado na nuvem!', 'success');
            }
            return;
          }
        }
      }

      // Fallback pedagógico local caso /api/lumi esteja indisponível
      const lower = text.toLowerCase();
      const hits = node.keywords.filter((k) => lower.includes(k)).length;
      if (hits >= 2) {
        const msg =
          'Você explicou o mecanismo pela raiz sem repetir fórmula decorada. O próximo nó da trilha já está liberado!';
        state.feynmanFeedback = {
          ok: true,
          title: 'Domínio confirmado! ✓ Selo liberado no Mapa',
          msg,
        };
        await saveNodeMastery(track.id, node.id, text, msg);
        showToast('Nó marcado como Dominado!', 'success');
      } else {
        state.feynmanFeedback = {
          ok: false,
          title: 'Faltou conectar o mecanismo central',
          msg: `Tente explicar com um exemplo prático como "${node.title}" funciona. Se travou na base, clique em "Voltar para a base".`,
        };
      }
    } catch {
      showToast('Não foi possível consultar a LumeAI agora. Tente novamente.', 'error');
    } finally {
      if (!signal.aborted) {
        state.feynmanLoading = false;
        render();
      }
    }
  }

  function renderMapaTab() {
    const track = getTrack();
    const node = getSelectedNode();
    const prereqNode = node.prereqId ? track.nodes.find((n) => n.id === node.prereqId) : null;
    const masteredCount = track.nodes.filter((n) => isMastered(track.id, n.id)).length;
    const pct = Math.round((masteredCount / track.nodes.length) * 100);
    const socialDraft = encodeURIComponent(`Travei em "${node.title}" no Mundo Educação (${track.title}). Alguém pode me ajudar a entender pela raiz?`);

    return `
      <div class="space-y-5">
        <!-- Seletor de Trilhas + Barra de Progresso -->
        <div class="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div class="flex flex-wrap items-center gap-2">
            ${TRACKS.map(
              (t) => `
              <button
                type="button"
                data-edu-track="${escapeText(t.id)}"
                class="px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  t.id === track.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-200'
                }"
              >${escapeText(t.title)}</button>
            `
            ).join('')}
          </div>
          <div class="flex items-center gap-3">
            <div class="text-right">
              <p class="text-[11px] font-bold text-slate-700">${masteredCount} de ${track.nodes.length} nós dominados</p>
              <div class="w-32 h-2 rounded-full bg-slate-100 overflow-hidden mt-1">
                <div class="h-full rounded-full bg-emerald-500 transition-all duration-300" style="width: ${pct}%"></div>
              </div>
            </div>
            <span class="text-xs font-extrabold text-emerald-700">${pct}%</span>
          </div>
        </div>

        <!-- Mapa Visual Conectado (Árvore de Pré-Requisitos) -->
        <section class="rounded-[22px] bg-white border border-slate-200 shadow-sm p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="font-display text-sm sm:text-base font-extrabold text-slate-900">Mapa de Pré-Requisitos — ${escapeText(track.title)}</h2>
              <p class="text-xs text-slate-500">Clique em qualquer nó para estudar pela raiz, voltar à base ou validar seu raciocínio com a LumeAI.</p>
            </div>
            <span class="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Trilha conectada
            </span>
          </div>

          <div class="relative flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-0">
            ${track.nodes
              .map((n, idx) => {
                const isSelected = n.id === node.id;
                const mastered = isMastered(track.id, n.id);
                const hasNext = idx < track.nodes.length - 1;
                return `
                  <button
                    type="button"
                    data-edu-node="${escapeText(n.id)}"
                    class="flex-1 text-left p-3.5 rounded-2xl border transition cursor-pointer relative z-10 ${
                      isSelected
                        ? 'bg-emerald-50/90 border-emerald-500 ring-2 ring-emerald-400/35 elolume-edu-node-active'
                        : mastered
                        ? 'bg-white border-emerald-300 hover:bg-emerald-50/40'
                        : 'bg-slate-50/80 border-slate-200 hover:border-emerald-300 hover:bg-white'
                    }"
                  >
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="text-[10px] font-extrabold uppercase tracking-wider ${mastered ? 'text-emerald-700' : 'text-slate-500'}">${escapeText(n.step)}</span>
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        mastered
                          ? 'bg-emerald-100 text-emerald-800'
                          : isSelected
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200/80 text-slate-600'
                      }">${mastered ? '✓ Dominado' : isSelected ? 'Estudando' : 'Pendente'}</span>
                    </div>
                    <p class="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug">${escapeText(n.title)}</p>
                  </button>
                  ${
                    hasNext
                      ? `<div class="hidden md:flex items-center justify-center w-9 shrink-0 -mx-0.5">
                           <svg viewBox="0 0 36 16" class="w-9 h-4 overflow-visible">
                             <line x1="0" y1="8" x2="36" y2="8" stroke="${mastered ? '#10B981' : '#CBD5E1'}" stroke-width="2" class="${mastered ? 'elolume-edu-trace-flow' : ''}" />
                             <circle cx="33" cy="8" r="3" fill="${mastered ? '#10B981' : '#CBD5E1'}" />
                           </svg>
                         </div>`
                      : ''
                  }
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- Estação de Estudo + Teste Feynman com LumeAI -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-7 rounded-[22px] bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">${escapeText(node.step)} · ${escapeText(track.area)}</span>
              ${
                prereqNode
                  ? `<button type="button" data-edu-node="${escapeText(prereqNode.id)}" class="px-3 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-800 transition cursor-pointer">
                       ← Travou? Voltar para a base (${escapeText(prereqNode.title)})
                     </button>`
                  : `<span class="text-[11px] font-semibold text-slate-400">Ponto de partida (raiz)</span>`
              }
            </div>

            <h3 class="font-display text-xl sm:text-2xl font-black text-slate-900">${escapeText(node.title)}</h3>
            <p class="text-sm text-slate-700 leading-relaxed">${escapeText(node.summary)}</p>

            <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">Na prática</p>
              <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${escapeText(node.example)}</p>
            </div>

            <!-- Pontes 1-clique com o Ecossistema EloLume -->
            <div class="pt-2 border-t border-slate-100 space-y-2.5">
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Conectado aos outros Mundos da EloLume</p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button type="button" data-edu-route="${escapeText(node.links.bookRoute)}" class="text-left p-3 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/80 transition cursor-pointer">
                  <p class="text-[10px] font-extrabold uppercase text-amber-800">Editorial</p>
                  <p class="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">${escapeText(node.links.bookLabel)} →</p>
                </button>
                <button type="button" data-edu-route="${escapeText(node.links.labRoute)}" class="text-left p-3 rounded-xl bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200/80 transition cursor-pointer">
                  <p class="text-[10px] font-extrabold uppercase text-blue-800">Tecnologia</p>
                  <p class="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">${escapeText(node.links.labLabel)} →</p>
                </button>
                <button type="button" data-edu-route="/social?type=duvida&world=educacao&draft=${socialDraft}" class="text-left p-3 rounded-xl bg-violet-50/70 hover:bg-violet-100/70 border border-violet-200/80 transition cursor-pointer">
                  <p class="text-[10px] font-extrabold uppercase text-violet-800">Praça Viva</p>
                  <p class="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">Travei aqui → Perguntar</p>
                </button>
              </div>
            </div>
          </div>

          <!-- Teste Feynman com LumeAI -->
          <div class="lg:col-span-5 rounded-[22px] bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-display text-base font-extrabold text-slate-900">Teste Feynman · LumeAI</h3>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">Sem decoreba</span>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed">
              Explique <strong>${escapeText(node.title)}</strong> com as suas próprias palavras em 2 a 4 linhas. A LumeAI avalia seu raciocínio e salva o selo <strong>Dominado</strong> na nuvem.
            </p>

            <textarea
              id="edu-feynman-input"
              rows="4"
              placeholder="Explique aqui com as suas próprias palavras..."
              class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            >${escapeText(state.feynmanText)}</textarea>

            <button
              type="button"
              id="edu-btn-feynman"
              ${state.feynmanLoading ? 'disabled' : ''}
              class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >${state.feynmanLoading ? 'LumeAI avaliando seu raciocínio...' : 'Validar raciocínio com a LumeAI →'}</button>

            ${
              state.feynmanFeedback
                ? `<div class="p-3.5 rounded-xl border text-xs leading-relaxed space-y-1 ${
                    state.feynmanFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }">
                     <p class="font-extrabold">${escapeText(state.feynmanFeedback.title)}</p>
                     <p>${escapeText(state.feynmanFeedback.msg)}</p>
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderCadernoTab() {
    const user = getUser();
    if (!user) {
      return `
        <div class="rounded-[22px] bg-white border border-slate-200 shadow-sm p-8 text-center max-w-xl mx-auto space-y-3">
          <h2 class="font-display text-lg font-extrabold text-slate-900">Seu Caderno Vivo na Nuvem</h2>
          <p class="text-xs sm:text-sm text-slate-600">
            Crie sua conta gratuita para montar cartões de revisão espaçada (1, 7 e 30 dias) sincronizados em qualquer dispositivo.
          </p>
          <button type="button" data-edu-auth="signup" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition">
            Criar conta gratuita
          </button>
        </div>
      `;
    }

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form id="edu-card-form" class="lg:col-span-5 rounded-[22px] bg-white border border-slate-200 shadow-sm p-5 space-y-3">
          <h2 class="font-display text-base font-extrabold text-slate-900">Criar Cartão de Revisão</h2>
          <p class="text-xs text-slate-500">Salve perguntas-chave para revisar em 1, 7 e 30 dias no Supabase.</p>
          <input
            id="edu-fc-front"
            type="text"
            required
            value="${escapeText(state.newFront)}"
            placeholder="Pergunta (frente do cartão)..."
            class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
          />
          <textarea
            id="edu-fc-back"
            rows="3"
            required
            placeholder="Resposta clara com suas palavras (verso)..."
            class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 p-3 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
          >${escapeText(state.newBack)}</textarea>
          <button
            type="submit"
            ${state.savingCard ? 'disabled' : ''}
            class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition disabled:opacity-60"
          >${state.savingCard ? 'Salvando...' : '+ Salvar no Caderno Vivo'}</button>
        </form>

        <div class="lg:col-span-7 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-base font-extrabold text-slate-900">Seus Cartões de Revisão (${state.flashcards.length})</h2>
            <span class="text-xs text-slate-500">Clique no cartão para virar</span>
          </div>
          ${
            state.flashcards.length === 0
              ? `<div class="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
                   Você ainda não criou cartões. Crie o primeiro ao lado para começar sua revisão espaçada!
                 </div>`
              : state.flashcards
                  .map((fc) => {
                    const flipped = state.flippedIds.has(fc.id);
                    return `
                      <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
                        <div class="flex items-center justify-between gap-2 text-[11px]">
                          <span class="font-bold text-emerald-700">${escapeText(fc.track_title || 'Geral')}</span>
                          <div class="flex items-center gap-2">
                            <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">${escapeText(formatNextReviewLabel(fc.next_review_at))}</span>
                            <button type="button" data-edu-del-fc="${escapeText(fc.id)}" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Excluir cartão">✕</button>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-edu-flip-fc="${escapeText(fc.id)}"
                          class="w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                            flipped ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                          }"
                        >
                          <p class="text-[10px] font-extrabold uppercase tracking-wider ${flipped ? 'text-emerald-700' : 'text-slate-400'}">
                            ${flipped ? 'Resposta (Verso)' : 'Pergunta (Clique para virar)'}
                          </p>
                          <p class="text-sm font-semibold text-slate-900 mt-1">${escapeText(flipped ? fc.back : fc.front)}</p>
                        </button>
                        ${
                          flipped
                            ? `<div class="flex flex-wrap gap-2">
                                 <button type="button" data-edu-rate-fc="${escapeText(fc.id)}:1" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer">Errei (1 dia)</button>
                                 <button type="button" data-edu-rate-fc="${escapeText(fc.id)}:7" class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer">Bom (7 dias)</button>
                                 <button type="button" data-edu-rate-fc="${escapeText(fc.id)}:30" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer">Fácil (30 dias)</button>
                               </div>`
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  }

  function renderSalasTab() {
    const user = getUser();
    const displayRooms = state.rooms.length > 0 ? state.rooms : DEFAULT_ROOMS;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Timer Pomodoro Real -->
        <div class="lg:col-span-6 rounded-[22px] bg-white border border-slate-200 shadow-sm p-6 text-center space-y-4">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Sessão de Foco Pomodoro
          </span>
          <p id="edu-pomo-clock" class="font-display text-5xl sm:text-6xl font-black tracking-tight text-slate-900">${formatClock(state.pomodoroSeconds)}</p>
          <input
            id="edu-pomo-goal"
            type="text"
            value="${escapeText(state.pomodoroGoal)}"
            placeholder="O que você vai destravar nesses 25 minutos?"
            class="w-full text-center rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-500"
          />
          <div class="flex items-center justify-center gap-2.5">
            <button id="edu-pomo-toggle" type="button" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition">
              ${state.pomodoroRunning ? 'Pausar foco' : 'Iniciar 25 min'}
            </button>
            <button id="edu-pomo-reset" type="button" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer transition">
              Zerar
            </button>
          </div>
        </div>

        <!-- Salas da Comunidade -->
        <div class="lg:col-span-6 rounded-[22px] bg-white border border-slate-200 shadow-sm p-5 space-y-4">
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-900">Salas de Estudo da Comunidade</h2>
            <p class="text-xs text-slate-500">Crie uma sala aberta ou entre para estudar junto com a comunidade na Praça Viva.</p>
          </div>

          <div class="space-y-2.5">
            ${displayRooms
              .map(
                (r) => `
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-slate-900 truncate">${escapeText(r.title)}</p>
                  <p class="text-[11px] text-slate-500 truncate">${escapeText(r.topic)} · por ${escapeText(r.creator_name || 'Membro')}</p>
                </div>
                <button
                  type="button"
                  data-edu-join-room="${escapeText(r.title)}"
                  class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0 transition"
                >Focar</button>
              </div>
            `
              )
              .join('')}
          </div>

          ${
            user
              ? `<form id="edu-room-form" class="pt-3 border-t border-slate-100 space-y-2">
                   <p class="text-[11px] font-bold text-slate-700">Abrir nova sala de estudo</p>
                   <div class="flex flex-col sm:flex-row gap-2">
                     <input id="edu-room-title" type="text" required value="${escapeText(state.newRoomTitle)}" placeholder="Nome da sala (ex.: Cálculo 1 pela raiz)" class="flex-1 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:border-emerald-500" />
                     <button type="submit" ${state.creatingRoom ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shrink-0 transition">
                       ${state.creatingRoom ? 'Criando...' : '+ Criar Sala'}
                     </button>
                   </div>
                 </form>`
              : `<button type="button" data-edu-auth="signup" class="w-full py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer transition">
                   Entre ou crie conta para abrir sua própria sala
                 </button>`
          }
        </div>
      </div>
    `;
  }

  function render() {
    stageElement.innerHTML = `
      <div class="max-w-6xl mx-auto space-y-5 pb-6">
        <!-- Cabeçalho Editorial Claro + Trilhas Esmeralda -->
        <header class="relative overflow-hidden rounded-[22px] bg-white border border-slate-200 shadow-sm p-5 sm:p-6">
          <svg aria-hidden="true" viewBox="0 0 360 120" fill="none" class="hidden md:block absolute right-0 top-0 w-[340px] h-full pointer-events-none select-none opacity-65">
            <g stroke="#10B981" stroke-opacity="0.22" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M 360 26 L 260 26 L 236 50 L 140 50" />
              <path d="M 360 56 L 290 56 L 264 82 L 195 82" />
              <path d="M 360 92 L 305 92 L 285 112" />
            </g>
            <g fill="#FFFFFF" stroke="#10B981" stroke-opacity="0.45" stroke-width="1.3">
              <circle cx="138" cy="50" r="3" />
              <circle cx="193" cy="82" r="2.8" />
            </g>
          </svg>

          <div class="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div class="space-y-1.5">
              <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                Mundo Educação
              </span>
              <h1 class="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Aprender pela raiz, sem decorar
              </h1>
              <p class="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Enxergue os pré-requisitos no mapa vivo, valide seu entendimento com a LumeAI no Modo Feynman e conecte cada estudo aos livros, laboratórios e à Praça Viva.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/80 shrink-0">
              ${[
                { id: 'mapa', label: 'Mapa pela Raiz' },
                { id: 'caderno', label: 'Caderno & Revisão' },
                { id: 'salas', label: 'Salas de Foco' },
              ]
                .map(
                  (t) => `
                <button
                  type="button"
                  data-edu-tab="${t.id}"
                  class="px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                    state.activeTab === t.id
                      ? 'font-bold bg-white text-emerald-800 shadow-xs'
                      : 'font-semibold text-slate-600 hover:text-slate-900'
                  }"
                >${t.label}</button>
              `
                )
                .join('')}
            </div>
          </div>
        </header>

        <main>
          ${
            state.activeTab === 'mapa'
              ? renderMapaTab()
              : state.activeTab === 'caderno'
              ? renderCadernoTab()
              : renderSalasTab()
          }
        </main>
      </div>
    `;
  }

  // Event listeners
  stageElement.addEventListener(
    'click',
    async (e) => {
      const authBtn = e.target.closest('[data-edu-auth]');
      if (authBtn) {
        openAuthModal(authBtn.getAttribute('data-edu-auth') || 'signup');
        return;
      }

      const routeBtn = e.target.closest('[data-edu-route]');
      if (routeBtn) {
        navigate(routeBtn.getAttribute('data-edu-route'));
        return;
      }

      const tabBtn = e.target.closest('[data-edu-tab]');
      if (tabBtn) {
        state.activeTab = tabBtn.getAttribute('data-edu-tab');
        render();
        return;
      }

      const trackBtn = e.target.closest('[data-edu-track]');
      if (trackBtn) {
        state.trackId = trackBtn.getAttribute('data-edu-track');
        state.selectedNodeId = getTrack().nodes[0].id;
        state.feynmanText = '';
        state.feynmanFeedback = null;
        render();
        return;
      }

      const nodeBtn = e.target.closest('[data-edu-node]');
      if (nodeBtn) {
        state.selectedNodeId = nodeBtn.getAttribute('data-edu-node');
        state.feynmanText = '';
        state.feynmanFeedback = null;
        render();
        return;
      }

      if (e.target.closest('#edu-btn-feynman')) {
        await evaluateFeynman();
        return;
      }

      const flipBtn = e.target.closest('[data-edu-flip-fc]');
      if (flipBtn) {
        const id = flipBtn.getAttribute('data-edu-flip-fc');
        if (state.flippedIds.has(id)) state.flippedIds.delete(id);
        else state.flippedIds.add(id);
        render();
        return;
      }

      const rateBtn = e.target.closest('[data-edu-rate-fc]');
      if (rateBtn) {
        const [id, daysStr] = rateBtn.getAttribute('data-edu-rate-fc').split(':');
        const days = Number(daysStr) || 1;
        const nextDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
        state.flashcards = state.flashcards.map((fc) =>
          fc.id === id ? { ...fc, interval_days: days, next_review_at: nextDate } : fc
        );
        state.flippedIds.delete(id);
        render();
        if (supabase && getUser()) {
          supabase
            .from('edu_flashcards')
            .update({ interval_days: days, next_review_at: nextDate })
            .eq('id', id)
            .then(() => showToast(`Revisão agendada para daqui a ${days} dia(s).`, 'success'))
            .catch(() => {});
        }
        return;
      }

      const delBtn = e.target.closest('[data-edu-del-fc]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-edu-del-fc');
        state.flashcards = state.flashcards.filter((fc) => fc.id !== id);
        render();
        if (supabase && getUser()) {
          supabase.from('edu_flashcards').delete().eq('id', id).catch(() => {});
        }
        return;
      }

      const joinBtn = e.target.closest('[data-edu-join-room]');
      if (joinBtn) {
        const title = joinBtn.getAttribute('data-edu-join-room');
        state.pomodoroGoal = title;
        state.pomodoroSeconds = 25 * 60;
        showToast(`Foco configurado para: ${title}`, 'info');
        render();
        return;
      }

      if (e.target.closest('#edu-pomo-toggle')) {
        state.pomodoroRunning = !state.pomodoroRunning;
        if (state.pomodoroRunning) {
          state.pomodoroInterval = setInterval(() => {
            if (state.pomodoroSeconds > 0) {
              state.pomodoroSeconds -= 1;
              const clock = stageElement.querySelector('#edu-pomo-clock');
              if (clock) clock.textContent = formatClock(state.pomodoroSeconds);
            } else {
              clearInterval(state.pomodoroInterval);
              state.pomodoroRunning = false;
              showToast('Sessão de 25 min concluída! Hora de uma pausa de 5 min.', 'success');
              render();
            }
          }, 1000);
        } else {
          clearInterval(state.pomodoroInterval);
        }
        render();
        return;
      }

      if (e.target.closest('#edu-pomo-reset')) {
        clearInterval(state.pomodoroInterval);
        state.pomodoroRunning = false;
        state.pomodoroSeconds = 25 * 60;
        render();
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'edu-feynman-input') state.feynmanText = e.target.value;
      if (e.target.id === 'edu-fc-front') state.newFront = e.target.value;
      if (e.target.id === 'edu-fc-back') state.newBack = e.target.value;
      if (e.target.id === 'edu-pomo-goal') state.pomodoroGoal = e.target.value;
      if (e.target.id === 'edu-room-title') state.newRoomTitle = e.target.value;
    },
    { signal }
  );

  stageElement.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id === 'edu-card-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) {
          openAuthModal('signup');
          return;
        }
        const front = state.newFront.trim();
        const back = state.newBack.trim();
        if (!front || !back || state.savingCard) return;

        state.savingCard = true;
        render();
        try {
          const payload = {
            user_id: user.id,
            track_title: getTrack().title,
            front,
            back,
            interval_days: 1,
            next_review_at: new Date().toISOString(),
          };
          if (supabase) {
            const { data, error } = await supabase
              .from('edu_flashcards')
              .insert(payload)
              .select('id, track_title, front, back, interval_days, next_review_at, created_at')
              .single();
            if (error) throw error;
            state.flashcards = [data, ...state.flashcards];
          }
          state.newFront = '';
          state.newBack = '';
          showToast('Cartão salvo no Caderno Vivo!', 'success');
        } catch (err) {
          showToast(err?.message || 'Execute o SQL do Mundo Educação no Supabase para salvar cartões.', 'error');
        } finally {
          state.savingCard = false;
          render();
        }
        return;
      }

      if (e.target.id === 'edu-room-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) {
          openAuthModal('signup');
          return;
        }
        const title = state.newRoomTitle.trim();
        if (!title || state.creatingRoom) return;

        state.creatingRoom = true;
        render();
        try {
          if (supabase) {
            const { data, error } = await supabase
              .from('edu_study_rooms')
              .insert({
                creator_id: user.id,
                creator_name: getProfile()?.full_name || 'Membro EloLume',
                title,
                topic: 'Foco 25/5 · Sala aberta',
                focus_minutes: 25,
              })
              .select('id, creator_id, creator_name, title, topic, focus_minutes, created_at')
              .single();
            if (error) throw error;
            state.rooms = [data, ...state.rooms];
          }
          state.newRoomTitle = '';
          showToast('Sala de estudo aberta para a comunidade!', 'success');
        } catch (err) {
          showToast(err?.message || 'Execute o SQL do Mundo Educação no Supabase para criar salas.', 'error');
        } finally {
          state.creatingRoom = false;
          render();
        }
      }
    },
    { signal }
  );

  const unsubscribe = store?.subscribe
    ? store.subscribe((next, prev) => {
        if (next.user?.id !== prev.user?.id) {
          loadCloudData();
        }
      })
    : () => {};

  render();
  loadCloudData();

  return () => {
    controller.abort();
    clearInterval(state.pomodoroInterval);
    unsubscribe();
  };
}
