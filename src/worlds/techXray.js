import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';
import { getSession } from '../services/auth.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';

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

export function mountTechXray({ stage, store, project, onBack }) {
  const controller = new AbortController();
  const { signal } = controller;

  const blocks = normalizeBlocks(project);
  const defaultIdx = blocks.length >= 2 ? 1 : 0;

  const state = {
    activeIndex: defaultIdx,
    chatByBlock: {}, // { [blockId]: [{ role: 'user'|'model', text: string }] }
    inputText: '',
    sending: false,
    copiedCode: false,
  };

  // Trava 100dvh + oculta header global (com limpeza garantida no unmount)
  document.documentElement.classList.add('elolume-xray-lock');
  document.body.classList.add('elolume-xray-lock');
  stage.classList.add('is-xray-stage');
  store?.setState?.({ hideHeader: true });

  function cleanup() {
    controller.abort();
    document.documentElement.classList.remove('elolume-xray-lock');
    document.body.classList.remove('elolume-xray-lock');
    stage.classList.remove('is-xray-stage');
    store?.setState?.({ hideHeader: false });
  }

  function renderBlockCard(block, idx) {
    const isActive = idx === state.activeIndex;
    return `
      <button
        type="button"
        data-xray-block="${idx}"
        class="w-full text-left rounded-2xl p-3.5 transition cursor-pointer border ${
          isActive
            ? 'bg-[#F0F8FF] border-blue-600 ring-2 ring-blue-500/20 shadow-md'
            : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50/70 shadow-sm'
        }"
      >
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="w-7 h-7 rounded-lg flex items-center justify-center ${
            isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
          }">
            ${getBlockIcon(block.icon)}
          </span>
          ${
            isActive
              ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">✓ Selecionado</span>`
              : `<span class="text-[10px] font-semibold text-slate-400">Bloco ${block.step}</span>`
          }
        </div>
        <div class="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
          ${block.step}. ${escapeText(block.title)}
        </div>
        <div class="text-[11px] text-slate-500 mt-1 leading-relaxed">
          ${escapeText(block.subtitle)}
        </div>
      </button>
    `;
  }

  function renderArchitectureDiagram() {
    // Layout especial idêntico à Imagem 2 quando há 4 blocos: 1 -> 2 -> (3 e 4 empilhados)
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

    // Fluxo linear responsivo para 1, 2, 3 ou 5+ blocos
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

  function render() {
    const activeBlock = blocks[state.activeIndex] || blocks[0];
    const messages = state.chatByBlock[activeBlock.id] || [];
    const stackList = Array.isArray(project?.stack) ? project.stack : [];
    const isInternalLab = typeof project?.demo_url === 'string' && project.demo_url.startsWith('/tecnologia?tab=lab');

    stage.innerHTML = `
      <div id="elolume-tech-xray" class="bg-[#F7F8FA] text-slate-900">
        <!-- Barra superior fina azul-gelo -->
        <header class="shrink-0 bg-[#F0F8FF] border-b border-[#BFDBFE] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              id="xray-back-btn"
              class="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-700 transition cursor-pointer shrink-0"
            >← Tecnologia</button>
            <span class="text-slate-300">|</span>
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#BFDBFE] text-blue-700 text-[11px] font-bold shrink-0">
              ⚡ Raio-X Vivo
            </span>
            <h1 class="text-sm sm:text-base font-extrabold text-slate-900 truncate">
              ${escapeText(project?.title || 'Projeto')}
            </h1>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            ${
              stackList.length > 0
                ? `<div class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-[#BFDBFE] text-[11px] font-medium text-slate-600">
                    ${stackList.map((s) => escapeText(s)).join(' • ')}
                  </div>`
                : ''
            }
            ${
              isInternalLab
                ? `<button
                    type="button"
                    id="xray-open-lab-btn"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
                  >🧪 Testar Lab</button>`
                : ''
            }
            ${
              project?.repo_url
                ? `<a
                    href="${escapeText(project.repo_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition"
                  >Ver no GitHub ↗</a>`
                : ''
            }
          </div>
        </header>

        <!-- Divisão 55% / 45% travada na altura restante -->
        <div class="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[55%_45%] overflow-hidden">
          <!-- Esquerda: Mapa Vivo da Arquitetura + Código (scroll próprio) -->
          <section class="min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-200">
            <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-sm sm:text-base font-bold text-slate-900">Mapa Vivo da Arquitetura</h2>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Interativo
                </span>
              </div>

              <div class="rounded-xl bg-[#F8FBFF] border border-slate-200/80 p-3.5 sm:p-4">
                ${renderArchitectureDiagram()}
              </div>

              <!-- Trecho principal de código do bloco ativo -->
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
                    >${state.copiedCode ? '✓ Copiado' : 'Copiar'}</button>
                  </div>
                </div>
                <pre class="p-4 text-xs font-mono text-sky-100 overflow-x-auto leading-relaxed"><code>${escapeText(activeBlock.code_snippet)}</code></pre>
              </div>
            </div>
          </section>

          <!-- Direita: LumeAI • Modo Raio-X (scroll próprio + input fixo no rodapé) -->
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

              ${
                messages.length > 0
                  ? `<div class="space-y-3 pt-2 border-t border-slate-100">
                      <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Conversa sobre este bloco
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
                state.sending
                  ? `<div class="rounded-2xl bg-[#F0F8FF] border border-[#BFDBFE] px-3.5 py-2.5 text-xs text-blue-800 animate-pulse">
                      LumeAI analisando o bloco "${escapeText(activeBlock.title)}"...
                    </div>`
                  : ''
              }
            </div>

            <!-- Campo interativo fixo na base (nunca cortado no notebook) -->
            <form id="xray-chat-form" class="shrink-0 p-3.5 border-t border-slate-200 bg-white flex items-center gap-2">
              <input
                type="text"
                id="xray-chat-input"
                value="${escapeText(state.inputText)}"
                placeholder="Pergunte à LumeAI sobre este bloco..."
                ${state.sending ? 'disabled' : ''}
                class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                ${state.sending ? 'disabled' : ''}
                aria-label="Enviar pergunta à LumeAI"
                class="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"/></svg>
              </button>
            </form>
          </aside>
        </div>
      </div>
    `;

    const scrollBox = stage.querySelector('#xray-lume-scroll');
    if (scrollBox && (messages.length > 0 || state.sending)) {
      scrollBox.scrollTop = scrollBox.scrollHeight;
    }
  }

  stage.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'xray-chat-input') {
        state.inputText = e.target.value;
      }
    },
    { signal }
  );

  stage.addEventListener(
    'click',
    async (e) => {
      if (e.target.closest('#xray-back-btn')) {
        cleanup();
        if (typeof onBack === 'function') {
          onBack();
        } else {
          navigate('/tecnologia');
        }
        return;
      }

      if (e.target.closest('#xray-open-lab-btn')) {
        cleanup();
        navigate(project.demo_url || '/tecnologia?tab=lab&lab=logic');
        return;
      }

      if (e.target.closest('#xray-editorial-bridge')) {
        cleanup();
        navigate('/editorial');
        return;
      }

      const blockBtn = e.target.closest('[data-xray-block]');
      if (blockBtn) {
        const nextIdx = Number(blockBtn.getAttribute('data-xray-block'));
        if (Number.isInteger(nextIdx) && nextIdx >= 0 && nextIdx < blocks.length) {
          state.activeIndex = nextIdx;
          state.copiedCode = false;
          render();
        }
        return;
      }

      if (e.target.closest('#xray-copy-code-btn')) {
        const activeBlock = blocks[state.activeIndex] || blocks[0];
        try {
          await navigator.clipboard.writeText(activeBlock.code_snippet);
          state.copiedCode = true;
          render();
          setTimeout(() => {
            if (!signal.aborted) {
              state.copiedCode = false;
              render();
            }
          }, 1800);
        } catch {
          showToast('Não foi possível copiar automaticamente.', 'error');
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id !== 'xray-chat-form') return;
      e.preventDefault();

      const question = state.inputText.trim();
      if (!question || state.sending) return;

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

      const activeBlock = blocks[state.activeIndex] || blocks[0];
      const blockId = activeBlock.id;
      const history = state.chatByBlock[blockId] || [];

      state.chatByBlock[blockId] = [...history, { role: 'user', text: question }];
      state.inputText = '';
      state.sending = true;
      render();

      const contextualPrompt = [
        `[Modo Raio-X Vivo — Projeto: "${project?.title || ''}" | Área: ${project?.area || 'Tecnologia'}]`,
        `[Bloco ${activeBlock.step}: ${activeBlock.title} (${activeBlock.subtitle})]`,
        `O que faz: ${activeBlock.what_it_does}`,
        `Por que existe: ${activeBlock.why_it_exists}`,
        `O que quebra sem ele: ${activeBlock.what_breaks}`,
        `Código:\n${activeBlock.code_snippet.slice(0, 650)}`,
        `Pergunta do estudante: ${question}`,
        `Responda de forma clara, didática e por primeiros princípios em português do Brasil.`,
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
        state.chatByBlock[blockId] = [
          ...state.chatByBlock[blockId],
          { role: 'model', text: data.reply || 'Não recebi uma resposta agora.' },
        ];
      } catch (err) {
        showToast(err?.message || 'Erro ao conversar com a LumeAI.', 'error');
        state.chatByBlock[blockId] = [
          ...state.chatByBlock[blockId],
          { role: 'model', text: 'Não consegui responder neste instante. Tente enviar novamente em alguns segundos.' },
        ];
      } finally {
        state.sending = false;
        render();
      }
    },
    { signal }
  );

  render();
  return cleanup;
}
