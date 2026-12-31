import { escapeText } from '../core/sanitize.js';
import { navigate } from '../core/router.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';
import { getSession } from '../services/auth.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';

const SUGGESTIONS = [
  {
    text: 'Estruturar capítulos de um livro',
    icon: `<svg class="w-4 h-4 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>`,
  },
  {
    text: 'Explicar um tema de tecnologia',
    icon: `<svg class="w-4 h-4 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>`,
  },
  {
    text: 'Montar um resumo de estudos',
    icon: `<svg class="w-4 h-4 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  },
  {
    text: 'Explorar obras na Biblioteca Viva',
    icon: `<svg class="w-4 h-4 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  },
];

function formatAssistantReply(text) {
  return escapeText(text)
    .split(/\n{2,}/)
    .map((p) => `<p class="leading-relaxed">${p.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export function mount(stageElement, { store } = {}) {
  const controller = new AbortController();
  const { signal } = controller;

  let messages = [];
  let isSending = false;
  let attachedFile = null;
  let isListening = false;
  let recognition = null;
  let draftInputText = '';

  function stopVoiceRecognition() {
    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.stop();
      } catch {
        // ignore
      }
      recognition = null;
    }
    isListening = false;
  }

  function toggleVoiceRecognition() {
    if (isListening) {
      stopVoiceRecognition();
      render();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast('Seu navegador não suporta ditado por voz. Use Chrome ou Edge.', 'info');
      return;
    }

    const inputEl = stageElement.querySelector('#lumeai-prompt-input');
    const baseText = inputEl ? inputEl.value.trim() : draftInputText.trim();

    try {
      recognition = new SpeechRecognition();
      recognition.lang = 'pt-BR';
      recognition.interimResults = true;
      recognition.continuous = false;

      isListening = true;
      render();

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const combined = baseText ? `${baseText} ${transcript.trim()}` : transcript.trim();
        draftInputText = combined;
        const activeInput = stageElement.querySelector('#lumeai-prompt-input');
        if (activeInput) {
          activeInput.value = combined;
          activeInput.focus();
        }
      };

      recognition.onerror = (event) => {
        stopVoiceRecognition();
        render();
        if (event.error === 'not-allowed') {
          showToast('Permita o acesso ao microfone no navegador para falar com a LumeAI.', 'error');
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          showToast('Não consegui capturar sua voz agora. Tente novamente.', 'info');
        }
      };

      recognition.onend = () => {
        stopVoiceRecognition();
        render();
      };

      recognition.start();
    } catch {
      stopVoiceRecognition();
      render();
      showToast('Não foi possível iniciar o microfone.', 'error');
    }
  }

  async function sendMessage(rawText) {
    const cleanText = String(rawText || '').trim();
    if (!cleanText || isSending) return;

    stopVoiceRecognition();
    draftInputText = '';

    let token = '';
    try {
      const session = await getSession();
      token = session?.access_token || '';
    } catch {
      token = '';
    }

    if (!token) {
      openAuthModal('login');
      messages.push({
        role: 'assistant',
        isError: true,
        text: 'Entre na sua conta EloLume para conversar com a LumeAI em tempo real.',
      });
      render();
      scrollToBottom();
      return;
    }

    const fullPrompt = (
      attachedFile
        ? `${cleanText}\n\n[Arquivo anexado: ${attachedFile.name}]\n${attachedFile.content.slice(0, 1400)}`
        : cleanText
    ).slice(0, 1950);

    const historyPayload = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        text: m.text,
      }));

    messages.push({
      role: 'user',
      text: cleanText,
      attachmentName: attachedFile ? attachedFile.name : null,
    });
    attachedFile = null;
    isSending = true;
    render();
    scrollToBottom();

    try {
      const state = store?.getState?.() || {};
      const res = await fetch('/api/lumi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: fullPrompt,
          history: historyPayload,
          context: {
            world: 'lumeai',
            userName: state.profile?.full_name || null,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Erro ao consultar a LumeAI (${res.status}).`);
      }

      const reply = data.reply || data.text || data.message || 'Recebi sua mensagem!';
      messages.push({ role: 'assistant', text: reply });
    } catch (err) {
      messages.push({
        role: 'assistant',
        isError: true,
        text: err?.message || 'Não consegui responder agora. Tente novamente em instantes.',
      });
    } finally {
      isSending = false;
      render();
      scrollToBottom();
    }
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      const scroller = stageElement.querySelector('#lumeai-chat-scroll');
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });
  }

  function render() {
    const hasConversation = messages.length > 0;

    stageElement.innerHTML = `
      <div class="relative flex flex-col min-h-[calc(100vh-48px)]">
        <!-- Topo 100% limpo: "+ Nova conversa" na esquerda e "Sair" na direita -->
        <div class="flex items-center justify-between gap-3 mb-5 relative z-20">
          <div class="flex items-center gap-2.5">
            <button
              type="button"
              id="lumeai-mobile-menu-btn"
              aria-label="Abrir menu"
              class="lg:hidden w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center shadow-xs"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>

            <button
              type="button"
              id="lumeai-new-chat-btn"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-[13.5px] font-medium text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition"
            >
              <span class="text-base leading-none text-slate-600">+</span>
              <span>Nova conversa</span>
            </button>
          </div>


        </div>

        <!-- Área Holográfica Projetada a partir do menu LumeAI -->
        <div class="relative flex-1 flex flex-col">
          <div class="lumeai-holo-beam hidden lg:block" aria-hidden="true"></div>

          <section class="lumeai-holo-frame relative flex-1 flex flex-col rounded-[28px] px-5 sm:px-10 pt-6 sm:pt-8 pb-6 overflow-hidden">
            <span class="lumeai-corner lumeai-corner-tl" aria-hidden="true"></span>
            <span class="lumeai-corner lumeai-corner-tr" aria-hidden="true"></span>
            <span class="lumeai-corner lumeai-corner-bl" aria-hidden="true"></span>
            <span class="lumeai-corner lumeai-corner-br" aria-hidden="true"></span>

            <!-- Botão sutil para fechar o holograma no canto superior direito interno -->
            <button
              type="button"
              id="lumeai-exit-btn"
              title="Fechar LumeAI"
              aria-label="Fechar LumeAI"
              class="absolute top-5 right-5 z-30 w-9 h-9 rounded-full bg-white/85 hover:bg-white border border-slate-200/85 text-slate-500 hover:text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,0.06)] backdrop-blur-sm flex items-center justify-center transition"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>

            ${
              hasConversation
                ? `
                  <div class="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0">
                    <img
                      src="${VISUAL_ASSETS.lumiWidget}"
                      alt=""
                      class="w-36 sm:w-44 h-auto object-contain opacity-[0.09] saturate-75"
                    />
                  </div>

                  <div
                    id="lumeai-chat-scroll"
                    class="relative z-10 flex-1 overflow-y-auto max-h-[calc(100vh-250px)] pr-1 space-y-4 pb-4 max-w-3xl w-full mx-auto"
                  >
                    ${messages
                      .map((msg) =>
                        msg.role === 'user'
                          ? `
                            <div class="flex justify-end">
                              <div class="max-w-[82%] rounded-2xl rounded-br-sm bg-[#2563EB] text-white px-4 py-3 text-sm shadow-sm space-y-1">
                                ${
                                  msg.attachmentName
                                    ? `<div class="text-[11px] text-blue-100 bg-white/15 px-2.5 py-1 rounded-lg inline-block">📎 ${escapeText(msg.attachmentName)}</div>`
                                    : ''
                                }
                                <div class="leading-relaxed whitespace-pre-wrap">${escapeText(msg.text)}</div>
                              </div>
                            </div>
                          `
                          : `
                            <div class="flex items-start gap-3">
                              <img
                                src="${VISUAL_ASSETS.lumeaiMenuIcon}"
                                alt="LumeAI"
                                class="w-8 h-8 rounded-full object-contain shrink-0 mt-0.5 shadow-xs"
                              />
                              <div class="max-w-[85%] rounded-2xl rounded-tl-sm bg-white/95 border ${
                                msg.isError ? 'border-amber-200 text-amber-900' : 'border-sky-100 text-slate-800'
                              } px-4 py-3 text-sm shadow-[0_4px_16px_rgba(15,23,42,0.04)] space-y-2">
                                ${formatAssistantReply(msg.text)}
                              </div>
                            </div>
                          `
                      )
                      .join('')}

                    ${
                      isSending
                        ? `
                          <div class="flex items-center gap-3">
                            <img src="${VISUAL_ASSETS.lumeaiMenuIcon}" alt="LumeAI" class="w-8 h-8 rounded-full object-contain shrink-0" />
                            <div class="rounded-2xl bg-white/90 border border-sky-100 px-4 py-2.5 text-xs text-slate-500">
                              LumeAI está iluminando sua resposta...
                            </div>
                          </div>
                        `
                        : ''
                    }
                  </div>
                `
                : `
                  <div class="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-2xl w-full mx-auto py-4 sm:py-6">
                    <img
                      src="${VISUAL_ASSETS.lumiWidget}"
                      alt="LumeAI"
                      class="w-32 sm:w-40 h-auto object-contain mb-4 opacity-90 drop-shadow-[0_12px_20px_rgba(37,99,235,0.12)] select-none pointer-events-none"
                    />

                    <h1 class="font-display text-3xl sm:text-[36px] font-extrabold tracking-tight text-[#0B1324]">
                      Precisa de uma luz?
                    </h1>
                    <p class="mt-2 text-sm sm:text-[15.5px] text-slate-600 max-w-lg">
                      Tire dúvidas, organize seus estudos ou escreva com apoio da LumeAI.
                    </p>

                    <div class="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                      ${SUGGESTIONS.map(
                        (item) => `
                          <button
                            type="button"
                            data-suggestion="${escapeText(item.text)}"
                            class="group flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white/95 hover:bg-white border border-slate-200/90 hover:border-blue-300 text-left text-[13.5px] font-medium text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_6px_18px_rgba(37,99,235,0.08)] transition"
                          >
                            ${item.icon}
                            <span class="leading-snug">${escapeText(item.text)}</span>
                          </button>
                        `
                      ).join('')}
                    </div>
                  </div>
                `
            }

            <!-- Barra ampla na base: Anexo + Input + Microfone (voz) + Botão Azul de Enviar -->
            <div class="relative z-20 mt-4 max-w-2xl w-full mx-auto">
              ${
                attachedFile
                  ? `
                    <div class="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs text-blue-700">
                      <span>📎 ${escapeText(attachedFile.name)}</span>
                      <button type="button" id="lumeai-remove-attachment" class="hover:text-blue-950 font-bold">✕</button>
                    </div>
                  `
                  : ''
              }

              <form
                id="lumeai-composer-form"
                class="flex items-center gap-2 bg-white rounded-2xl border ${
                  isListening ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-200/95'
                } shadow-[0_8px_28px_rgba(15,23,42,0.08)] px-3 py-2 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition"
              >
                <input
                  id="lumeai-file-input"
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  class="hidden"
                />
                <button
                  type="button"
                  id="lumeai-attach-btn"
                  title="Anexar arquivo de texto"
                  class="w-9 h-9 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0 transition"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                  </svg>
                </button>

                <input
                  id="lumeai-prompt-input"
                  type="text"
                  autocomplete="off"
                  value="${escapeText(draftInputText)}"
                  placeholder="${isListening ? 'Ouvindo sua voz... pode falar' : 'Pergunte qualquer coisa à LumeAI...'}"
                  class="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none py-1.5"
                />

                <button
                  type="button"
                  id="lumeai-mic-btn"
                  title="${isListening ? 'Parar gravação de voz' : 'Falar por microfone'}"
                  aria-label="${isListening ? 'Parar gravação de voz' : 'Falar por microfone'}"
                  class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isListening
                      ? 'bg-rose-50 text-rose-600 border border-rose-200 animate-pulse'
                      : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
                  }"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                    <line x1="12" x2="12" y1="19" y2="22"/>
                  </svg>
                </button>

                <button
                  type="submit"
                  ${isSending ? 'disabled' : ''}
                  aria-label="Enviar mensagem"
                  class="w-10 h-10 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm transition disabled:opacity-50"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 2L11 13"/>
                    <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
                  </svg>
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  stageElement.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'lumeai-prompt-input') {
        draftInputText = e.target.value;
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('#lumeai-mobile-menu-btn')) {
        window.dispatchEvent(new CustomEvent('elolume:toggle-mobile-sidebar'));
        return;
      }
      if (e.target.closest('#lumeai-exit-btn')) {
        stopVoiceRecognition();
        navigate('/');
        return;
      }
      if (e.target.closest('#lumeai-new-chat-btn')) {
        stopVoiceRecognition();
        messages = [];
        attachedFile = null;
        draftInputText = '';
        isSending = false;
        render();
        return;
      }
      if (e.target.closest('#lumeai-attach-btn')) {
        stageElement.querySelector('#lumeai-file-input')?.click();
        return;
      }
      if (e.target.closest('#lumeai-remove-attachment')) {
        attachedFile = null;
        render();
        return;
      }
      if (e.target.closest('#lumeai-mic-btn')) {
        toggleVoiceRecognition();
        return;
      }
      const suggestionBtn = e.target.closest('[data-suggestion]');
      if (suggestionBtn) {
        sendMessage(suggestionBtn.dataset.suggestion);
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    async (e) => {
      if (e.target.id === 'lumeai-file-input') {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          attachedFile = { name: file.name, content: text };
          render();
        } catch {
          attachedFile = null;
        }
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'submit',
    (e) => {
      if (e.target.id !== 'lumeai-composer-form') return;
      e.preventDefault();
      const input = stageElement.querySelector('#lumeai-prompt-input');
      const text = input?.value?.trim();
      if (!text) return;
      input.value = '';
      draftInputText = '';
      sendMessage(text);
    },
    { signal }
  );

  render();

  try {
    const prefill = sessionStorage.getItem('elolume_lumeai_prefill');
    if (prefill && prefill.trim()) {
      sessionStorage.removeItem('elolume_lumeai_prefill');
      sendMessage(prefill.trim());
    }
  } catch {
    // ignore storage errors
  }

  return () => {
    stopVoiceRecognition();
    controller.abort();
  };
}
