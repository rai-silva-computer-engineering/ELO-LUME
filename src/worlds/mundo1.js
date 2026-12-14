export function mount(container) {
  const controller = new AbortController();

  container.innerHTML = `
    <section class="space-y-4">
      <span class="text-xs uppercase tracking-wider text-cyan-400">Sub-ecossistema</span>
      <h1 class="text-2xl font-bold text-white">Mundo 1</h1>
      <p class="text-slate-400">Módulo isolado em <code>src/worlds/mundo1.js</code> pronto para receber as funcionalidades deste mundo.</p>
    </section>
  `;

  return function unmount() {
    controller.abort();
  };
}
