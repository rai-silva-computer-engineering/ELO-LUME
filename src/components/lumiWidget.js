import { escapeText } from '../core/sanitize.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';

export function initLumiWidget(container, store) {
  if (!container) return;

  let isOpen = false;
  let isSending = false;
  const messages = [
    {
      role: 'assistant',
      text: 'Olá! Eu sou a LumiAI. Como posso iluminar seus estudos, pesquisas ou publicações hoje?',
    },
  ];

  async function sendToLumi(promptText) {
    messages.push({ role: 'user', text: promptText });
    isSending = true;
    render();

    try {
      const state = store?.getState?.() || {};
      const res = await fetch('/api/lumi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptText,
          context: {
            route: state.currentRoute || '/',
            breadcrumb: state.breadcrumb || 'Universo',
          },
        }),
      });

      if (!res.ok) {
        throw new Error('Serviço LumiAI ainda não configurado na Vercel.');
      }

      const data = await res.json();
      const reply = data.reply || data.text || data.message || 'Recebi sua mensagem!';
      messages.push({ role: 'assistant', text: reply });
    } catch {
      messages.push({
        role: 'assistant',
        text: 'Estou pronta no visual! Assim que a chave GEMINI_API_KEY for ativada na Vercel, respondo em tempo real por aqui.',
      });
    } finally {
      isSending = false;
      render();
      const list = container.querySelector('#lumi-messages-list');
      if (list) list.scrollTop = list.scrollHeight;
    }
  }

  window.addEventListener('elolume:open-lumi', () => {
    isOpen = true;
    render();
  });

  function render() {
    container.innerHTML = `
      <div class="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
        ${
          isOpen
            ? `
              <div class="mb-3 w-[320px] sm:w-[360px] rounded-3xl bg-white border border-slate-200 shadow-[0_20px_50px_rgba(15,23,42,0.16)] overflow-hidden flex flex-col">
                <div class="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
                  <div class="flex items-center gap-2.5">
                    <img src="${VISUAL_ASSETS.lumiWidget}" alt="LumiAI" class="w-8 h-8 object-contain bg-white/95 rounded-full p-0.5" />
                    <div>
                      <div class="text-sm font-bold leading-tight">LumiAI</div>
                      <div class="text-[11px] text-blue-100">Assistente do Ecossistema EloLume</div>
                    </div>
                  </div>
                  <button type="button" id="lumi-close-btn" class="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center text-sm">✕</button>
                </div>

                <div id="lumi-messages-list" class="p-4 space-y-2.5 max-h-72 overflow-y-auto bg-[#F8FAFC] text-xs">
                  ${messages
                    .map((m) =>
                      m.role === 'user'
                        ? `<div class="flex justify-end"><div class="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 text-white px-3.5 py-2 leading-relaxed">${escapeText(m.text)}</div></div>`
                        : `<div class="flex justify-start"><div class="max-w-[85%] rounded-2xl rounded-bl-sm bg-white border border-slate-200 text-slate-700 px-3.5 py-2 leading-relaxed shadow-xs">${escapeText(m.text)}</div></div>`
                    )
                    .join('')}
                  ${
                    isSending
                      ? `<div class="text-[11px] text-slate-400 italic">LumiAI está pensando...</div>`
                      : ''
                  }
                </div>

                <form id="lumi-chat-form" class="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
                  <input
                    id="lumi-chat-input"
                    type="text"
                    required
                    placeholder="Pergunte algo à LumiAI..."
                    class="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-400"
                  />
                  <button
                    type="submit"
                    ${isSending ? 'disabled' : ''}
                    class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition disabled:opacity-50"
                  >Enviar</button>
                </form>
              </div>
            `
            : ''
        }

        <!-- Botão Flutuante Igual ao Conceito: Balão + Mascote LumiAI -->
        <button
          type="button"
          id="lumi-toggle-btn"
          class="group flex flex-col items-end focus:outline-none"
          aria-label="Abrir LumiAI"
        >
          ${
            !isOpen
              ? `
                <div class="relative mb-1.5 mr-1 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-[0_6px_18px_rgba(15,23,42,0.08)] text-[12.5px] font-semibold text-slate-800 group-hover:border-blue-300 transition">
                  Precisa de uma luz?
                  <span class="absolute -bottom-1.5 right-6 w-3 h-3 bg-white border-r border-b border-slate-200/90 rotate-45"></span>
                </div>
              `
              : ''
          }
          <img
            src="${VISUAL_ASSETS.lumiWidget}"
            alt="LumiAI — Precisa de uma luz?"
            class="w-20 h-20 sm:w-[88px] sm:h-[88px] object-contain drop-shadow-[0_10px_18px_rgba(15,23,42,0.16)] group-hover:scale-105 transition-transform duration-200 select-none"
          />
        </button>
      </div>
    `;

    container.querySelector('#lumi-toggle-btn')?.addEventListener('click', () => {
      isOpen = !isOpen;
      render();
    });

    container.querySelector('#lumi-close-btn')?.addEventListener('click', () => {
      isOpen = false;
      render();
    });

    container.querySelector('#lumi-chat-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#lumi-chat-input');
      const text = input?.value?.trim();
      if (!text || isSending) return;
      input.value = '';
      sendToLumi(text);
    });
  }

  render();
}
