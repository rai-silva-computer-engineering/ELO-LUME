import { sanitizeHtml } from '../core/sanitize.js';
import { askLumi } from '../services/lumiClient.js';
import { showToast } from './toast.js';

export function initLumiWidget(container, store) {
  const history = [];

  function render() {
    const isOpen = store.getState().lumiOpen;
    container.innerHTML = isOpen
      ? `
        <section class="fixed bottom-5 right-5 z-40 w-80 sm:w-96 rounded-2xl border border-cyan-500/30 bg-slate-950/95 backdrop-blur shadow-2xl flex flex-col overflow-hidden" aria-label="Assistente LumiAI">
          <div class="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <span class="text-sm font-semibold text-cyan-300">LumiAI</span>
            <button type="button" id="lumi-close-btn" class="text-xs text-slate-400 hover:text-white">Fechar</button>
          </div>
          <div id="lumi-messages" class="p-4 h-72 overflow-y-auto space-y-3 text-sm"></div>
          <form id="lumi-form" class="p-3 border-t border-slate-800 flex gap-2">
            <input id="lumi-input" type="text" required placeholder="Pergunte à LumiAI..." class="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-white focus:outline-none focus:border-cyan-400" />
            <button type="submit" class="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs">Enviar</button>
          </form>
        </section>
      `
      : `
        <button type="button" id="lumi-open-btn" class="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm shadow-lg lumi-glow">
          LumiAI
        </button>
      `;

    if (isOpen) {
      const list = container.querySelector('#lumi-messages');
      history.forEach((msg) => {
        const bubble = document.createElement('div');
        bubble.className = msg.role === 'user'
          ? 'ml-8 p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-slate-100'
          : 'mr-8 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200';
        bubble.innerHTML = sanitizeHtml(msg.text);
        list.appendChild(bubble);
      });
      list.scrollTop = list.scrollHeight;
    }
  }

  container.addEventListener('click', (event) => {
    if (event.target.id === 'lumi-open-btn') store.setState({ lumiOpen: true });
    if (event.target.id === 'lumi-close-btn') store.setState({ lumiOpen: false });
  });

  container.addEventListener('submit', async (event) => {
    if (event.target.id !== 'lumi-form') return;
    event.preventDefault();
    const input = container.querySelector('#lumi-input');
    const message = input.value.trim();
    if (!message) return;

    history.push({ role: 'user', text: message });
    input.value = '';
    render();

    try {
      const data = await askLumi({
        message,
        context: { world: store.getState().currentRoute },
        history: history.slice(-6),
      });
      history.push({ role: 'model', text: data.reply || 'Sem resposta.' });
      render();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  render();
  return store.subscribe(render);
}
