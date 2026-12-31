
export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const colors = {
    info: 'border-cyan-500/40 bg-slate-900/95 text-slate-100',
    success: 'border-emerald-500/40 bg-slate-900/95 text-emerald-200',
    error: 'border-rose-500/40 bg-slate-900/95 text-rose-200',
  };

  const toast = document.createElement('div');
  toast.className = `px-4 py-2.5 rounded-lg border text-sm shadow-lg transition-opacity ${colors[type] || colors.info}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}
