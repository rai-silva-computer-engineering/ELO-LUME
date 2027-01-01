@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html,
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background-color: #edf1f7;
    color: #0f172a;
    margin: 0;
    padding: 0;
  }

  h1,
  h2,
  h3,
  .font-display {
    font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  }
}

/* =========================================================
   Gaveta Retrátil Global (☰) — Desktop + Mobile
   Sempre oculta fora da tela até receber .is-drawer-open
   ========================================================= */
#app-sidebar {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  height: 100dvh !important;
  width: 276px;
  max-width: 85vw;
  z-index: 60 !important;
  transform: translateX(-100%) !important;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.22s ease !important;
  visibility: hidden;
  pointer-events: none;
}

#app-sidebar.is-drawer-open {
  transform: translateX(0) !important;
  visibility: visible !important;
  pointer-events: auto !important;
}

#sidebar-backdrop {
  position: fixed !important;
  inset: 0 !important;
  z-index: 55 !important;
}

/* =========================================================
   Trava de altura exata (100dvh) para a Mesa do Autor (Editor)
   Impede rolagem da página inteira e mantém rodapé sempre visível
   ========================================================= */
html.elolume-editor-lock,
body.elolume-editor-lock,
html.elolume-editor-lock #elolume-app,
body.elolume-editor-lock #elolume-app,
html.elolume-editor-lock #app-shell,
body.elolume-editor-lock #app-shell,
html.elolume-editor-lock #app-main,
body.elolume-editor-lock #app-main,
html.elolume-editor-lock #app-content,
body.elolume-editor-lock #app-content,
html.elolume-editor-lock #world-stage,
body.elolume-editor-lock #world-stage,
#world-stage.is-editor-stage {
  height: 100dvh !important;
  max-height: 100dvh !important;
  min-height: 0 !important;
  overflow: hidden !important;
  margin: 0 !important;
  padding: 0 !important;
  max-width: none !important;
}

html.elolume-editor-lock #app-header,
body.elolume-editor-lock #app-header {
  display: none !important;
}

#elolume-fullscreen-editor {
  display: flex !important;
  flex-direction: column !important;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* Banner Hero do Universo — fiel ao conceito EloLume */
.elolume-hero-banner {
  background:
    radial-gradient(circle at 66% 52%, rgba(255, 245, 214, 0.72) 0%, rgba(255, 245, 214, 0) 42%),
    radial-gradient(circle at 88% 22%, rgba(191, 219, 254, 0.75) 0%, rgba(191, 219, 254, 0) 45%),
    linear-gradient(112deg, #f8fbff 0%, #f1f6fe 38%, #e2effe 72%, #e9f3ff 100%);
  border: 1px solid rgba(191, 219, 254, 0.85);
  box-shadow:
    0 14px 36px rgba(37, 99, 235, 0.07),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

/* Animação suave da LumiAI flutuando */
@keyframes elolumeFloat {
  0%,
  100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-7px);
  }
}

.elolume-lumi-float {
  animation: elolumeFloat 3.8s ease-in-out infinite;
}

/* Cards dos 5 Mundos */
.elolume-world-card {
  background: #ffffff;
  border: 1px solid rgba(148, 163, 184, 0.42);
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.065);
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}

.elolume-world-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 32px rgba(37, 99, 235, 0.11);
  border-color: rgba(147, 197, 253, 0.9);
}

/* Scrollbar discreta */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.45);
  border-radius: 9999px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.65);
}

/* =========================================================
   Tela Dedicada LumeAI — Holograma Suave em CSS Puro
   ========================================================= */
.lumeai-holo-beam {
  position: absolute;
  top: 28px;
  left: -96px;
  width: 240px;
  height: 290px;
  pointer-events: none;
  z-index: 5;
  background:
    linear-gradient(108deg, rgba(251, 191, 36, 0.34) 0%, rgba(56, 189, 248, 0.24) 36%, rgba(186, 230, 253, 0.08) 72%, rgba(255, 255, 255, 0) 100%);
  clip-path: polygon(0% 18%, 100% 0%, 100% 100%, 0% 34%);
  filter: blur(10px);
  opacity: 0.9;
  animation: lumeaiBeamPulse 5.5s ease-in-out infinite;
}

.lumeai-holo-frame {
  background:
    radial-gradient(circle at 12% 20%, rgba(186, 230, 253, 0.35) 0%, rgba(255, 255, 255, 0) 42%),
    radial-gradient(circle at 50% 0%, rgba(254, 240, 138, 0.22) 0%, rgba(255, 255, 255, 0) 36%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(248, 251, 255, 0.96) 100%);
  border: 1.5px solid rgba(125, 211, 252, 0.65);
  box-shadow:
    0 0 0 1px rgba(253, 224, 71, 0.25),
    0 18px 46px rgba(37, 99, 235, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
}

.lumeai-corner {
  position: absolute;
  width: 26px;
  height: 26px;
  pointer-events: none;
  border-color: rgba(56, 189, 248, 0.55);
}

.lumeai-corner-tl {
  top: 10px;
  left: 10px;
  border-top: 2px solid rgba(251, 191, 36, 0.6);
  border-left: 2px solid rgba(251, 191, 36, 0.6);
  border-top-left-radius: 14px;
}

.lumeai-corner-tr {
  top: 10px;
  right: 10px;
  border-top: 2px solid rgba(251, 191, 36, 0.55);
  border-right: 2px solid rgba(56, 189, 248, 0.6);
  border-top-right-radius: 14px;
}

.lumeai-corner-bl {
  bottom: 10px;
  left: 10px;
  border-bottom: 2px solid rgba(251, 191, 36, 0.5);
  border-left: 2px solid rgba(56, 189, 248, 0.55);
  border-bottom-left-radius: 14px;
}

.lumeai-corner-br {
  bottom: 10px;
  right: 10px;
  border-bottom: 2px solid rgba(251, 191, 36, 0.55);
  border-right: 2px solid rgba(56, 189, 248, 0.6);
  border-bottom-right-radius: 14px;
}

@keyframes lumeaiBeamPulse {
  0%,
  100% {
    opacity: 0.82;
  }
  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .elolume-lumi-float,
  .lumeai-holo-beam {
    animation: none !important;
  }
}

/* =========================================================
   Mundo Editorial — Assinatura 10% Pergaminho / Âmbar Suave
   ========================================================= */
.editorial-hero-banner {
  background: linear-gradient(118deg, #fffdf7 0%, #fef6e4 100%);
  border: 1px solid #fde68a;
  box-shadow: 0 8px 24px rgba(217, 119, 6, 0.06);
}

/* =========================================================
   Mundo Tecnologia — Assinatura 10% Azul-Gelo & Trava Raio-X (100dvh)
   ========================================================= */
.tech-hero-banner {
  background: linear-gradient(118deg, #f8fbff 0%, #f0f8ff 100%);
  border: 1px solid #bfdbfe;
  box-shadow: 0 8px 24px rgba(37, 99, 235, 0.06);
}

html.elolume-xray-lock,
body.elolume-xray-lock,
html.elolume-xray-lock #elolume-app,
body.elolume-xray-lock #elolume-app,
html.elolume-xray-lock #app-shell,
body.elolume-xray-lock #app-shell,
html.elolume-xray-lock #app-main,
body.elolume-xray-lock #app-main,
html.elolume-xray-lock #app-content,
body.elolume-xray-lock #app-content,
html.elolume-xray-lock #world-stage,
body.elolume-xray-lock #world-stage,
#world-stage.is-xray-stage {
  height: 100dvh !important;
  max-height: 100dvh !important;
  min-height: 0 !important;
  overflow: hidden !important;
  margin: 0 !important;
  padding: 0 !important;
  max-width: none !important;
}

html.elolume-xray-lock #app-header,
body.elolume-xray-lock #app-header {
  display: none !important;
}

#elolume-tech-xray {
  display: flex !important;
  flex-direction: column !important;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* =========================================================
   Refinamento Visual Global — Contraste de Cards & Topo
   ========================================================= */
#app-header {
  background-color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(203, 213, 225, 0.85);
}

#world-stage .bg-white.border-slate-200,
#world-stage .bg-white.border-slate-200\/80 {
  border-color: rgba(148, 163, 184, 0.42);
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.045);
}

/* =========================================================
   Barra Inferior Estilo Aplicativo (Somente Celular < 768px)
   ========================================================= */
#elolume-mobile-nav {
  display: none;
}

@media (max-width: 767px) {
  #app-content {
    padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px));
  }

  #elolume-mobile-nav {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-items: center;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 48;
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-top: 1px solid rgba(203, 213, 225, 0.9);
    box-shadow: 0 -6px 22px rgba(15, 23, 42, 0.08);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px));
  }
}

html.elolume-editor-lock #elolume-mobile-nav,
body.elolume-editor-lock #elolume-mobile-nav,
html.elolume-xray-lock #elolume-mobile-nav,
body.elolume-xray-lock #elolume-mobile-nav {
  display: none !important;
}
