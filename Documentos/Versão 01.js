<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Elo Lume — Plataforma Editorial e de Leitura</title>

  <!-- Fontes: Inter (Interface) e Lora (Leitura Editorial) -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Lora:ital,wght@0,500;0,600;0,700;1,400&display=swap" rel="stylesheet" />

  <!-- Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            serif: ['Lora', 'Georgia', 'serif']
          }
        }
      }
    };
  </script>

  <style>
    body {
      font-family: 'Inter', system-ui, sans-serif;
    }

    /* Lombada e sombra realista para capas de livros */
    .book-mockup {
      box-shadow:
        inset 4px 0 10px rgba(255, 255, 255, 0.22),
        inset -2px 0 6px rgba(0, 0, 0, 0.35),
        0 10px 22px -6px rgba(15, 23, 42, 0.28);
    }

    /* Barra lateral recolhida no desktop */
    .sidebar-collapsed .sidebar-label {
      display: none;
    }
    .sidebar-collapsed .sidebar-center {
      justify-content: center;
      padding-left: 0;
      padding-right: 0;
    }

    /* Tipografia editorial do leitor */
    .reader-prose p {
      margin-bottom: 1.35em;
    }
    .reader-prose h2 {
      font-weight: 700;
      font-size: 1.35em;
      margin-top: 1.6em;
      margin-bottom: 0.6em;
    }
    .reader-prose blockquote {
      border-left: 3px solid currentColor;
      padding-left: 1rem;
      opacity: 0.85;
      font-style: italic;
      margin: 1.25em 0;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .fade-in {
      animation: fadeIn 0.2s ease-out forwards;
    }
  </style>
</head>
<body class="bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 min-h-screen flex overflow-x-hidden transition-colors duration-200">

  <!-- Backdrop Mobile para Menu Lateral -->
  <div id="sidebar-backdrop" onclick="toggleMobileSidebar(false)" class="fixed inset-0 bg-black/50 z-40 hidden lg:hidden backdrop-blur-xs"></div>

  <!-- ===================================================================== -->
  <!-- MENU LATERAL ESQUERDO (ESTILO GEMINI / RETRÁTIL)                      -->
  <!-- ===================================================================== -->
  <aside id="sidebar" class="fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-slate-100/95 dark:bg-zinc-900 border-r border-slate-200/90 dark:border-zinc-800 flex flex-col justify-between transition-all duration-200 -translate-x-full lg:translate-x-0 shrink-0">

    <!-- Topo da Barra Lateral -->
    <div class="p-3.5 space-y-3 overflow-y-auto flex-1">
      <div class="flex items-center justify-between gap-2 px-1.5 pt-1">
        <button onclick="navigateTo('vitrine'); toggleMobileSidebar(false);" class="flex items-center gap-2.5 min-w-0 text-left">
          <div class="w-8 h-8 rounded-xl bg-indigo-900 dark:bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div class="sidebar-label min-w-0">
            <div class="font-bold text-sm text-slate-900 dark:text-white tracking-tight truncate">Elo Lume</div>
            <div class="text-[10px] text-slate-500 dark:text-zinc-400 truncate">Plataforma Editorial</div>
          </div>
        </button>

        <button onclick="toggleMobileSidebar(false)" class="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800" aria-label="Fechar menu">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <!-- Botão Novo Livro (Apenas para Autor Logado) -->
      <button
        id="nav-btn-new-book"
        onclick="openNewBookModal(); toggleMobileSidebar(false);"
        class="hidden w-full py-2.5 px-3.5 rounded-2xl bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-semibold items-center gap-2.5 shadow-xs transition sidebar-center"
      >
        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
        <span class="sidebar-label truncate">Novo Livro</span>
      </button>

      <!-- Navegação Principal -->
      <nav class="space-y-1 pt-1">
        <button
          id="nav-item-vitrine"
          onclick="navigateTo('vitrine'); toggleMobileSidebar(false);"
          class="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-3 text-slate-700 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition sidebar-center"
          title="Vitrine Principal"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          <span class="sidebar-label truncate">Vitrine Principal</span>
        </button>

        <button
          id="nav-item-catalog"
          onclick="navigateTo('catalog'); toggleMobileSidebar(false);"
          class="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-3 text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition sidebar-center"
          title="Catálogo Completo"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" /></svg>
          <span class="sidebar-label truncate">Catálogo</span>
        </button>

        <button
          id="nav-item-how-it-works"
          onclick="navigateTo('how-it-works'); toggleMobileSidebar(false);"
          class="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-3 text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition sidebar-center"
          title="Como funciona"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          <span class="sidebar-label truncate">Como funciona</span>
        </button>

        <button
          id="nav-item-quem-somos"
          onclick="openQuemSomos()"
          class="w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-3 text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition sidebar-center"
          title="Quem Somos"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span class="sidebar-label truncate">Quem Somos</span>
        </button>

        <!-- Meus Livros & Estúdio (Apenas Autor Logado) -->
        <button
          id="nav-item-studio"
          onclick="navigateTo('my-books'); toggleMobileSidebar(false);"
          class="hidden w-full py-2.5 px-3 rounded-xl text-xs font-semibold items-center gap-3 text-indigo-800 dark:text-indigo-300 bg-indigo-100/70 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition sidebar-center"
          title="Meus Livros e Estúdio"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          <span class="sidebar-label truncate">Meus Livros & Estúdio</span>
        </button>
      </nav>

      <!-- Áreas de Conhecimento na Barra Lateral -->
      <div class="sidebar-label pt-3 border-t border-slate-200/80 dark:border-zinc-800">
        <div class="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Áreas de Conhecimento
        </div>
        <div id="sidebar-areas-list" class="space-y-0.5 max-h-56 overflow-y-auto pr-1"></div>
      </div>
    </div>

    <!-- Rodapé da Barra Lateral: Tema + Card de Perfil (Estilo Google/Gemini) -->
    <div class="p-3 border-t border-slate-200/90 dark:border-zinc-800 space-y-2 relative">
      <button
        onclick="toggleDarkMode()"
        class="w-full py-2 px-3 rounded-xl text-xs font-medium flex items-center gap-3 text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition sidebar-center"
      >
        <svg id="sidebar-theme-icon" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
        <span id="sidebar-theme-label" class="sidebar-label truncate">Modo Escuro</span>
      </button>

      <!-- Estado Deslogado -->
      <div id="sidebar-auth-logged-out">
        <button
          onclick="openAuthModal('login'); toggleMobileSidebar(false);"
          class="w-full py-2.5 px-3 rounded-2xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:border-indigo-500 text-xs font-semibold flex items-center gap-2.5 shadow-2xs transition sidebar-center"
        >
          <svg class="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
          <span class="sidebar-label truncate">Entrar / Criar Conta</span>
        </button>
      </div>

      <!-- Estado Logado (Card de Perfil Clicável) -->
      <div id="sidebar-auth-logged-in" class="hidden">
        <button
          onclick="toggleProfilePopover(event)"
          class="w-full p-2 rounded-2xl hover:bg-slate-200/75 dark:hover:bg-zinc-800 flex items-center gap-2.5 text-left transition sidebar-center"
        >
          <div id="sidebar-user-avatar" class="shrink-0"></div>
          <div class="sidebar-label min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <span id="sidebar-user-name" class="text-xs font-bold text-slate-900 dark:text-white truncate"></span>
              <span id="sidebar-user-role-badge" class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 shrink-0"></span>
            </div>
            <div id="sidebar-user-email" class="text-[10px] text-slate-500 dark:text-zinc-400 truncate"></div>
          </div>
        </button>

        <!-- Popover de Conta (Estilo Google) -->
        <div
          id="profile-popover"
          class="hidden fixed bottom-16 left-3 w-80 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-zinc-700 p-4 z-50 fade-in"
        >
          <div class="text-center space-y-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div id="popover-email" class="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate"></div>
            <div class="relative inline-block mx-auto">
              <div id="popover-avatar"></div>
              <button
                onclick="openManageAccountModal()"
                title="Alterar foto de perfil"
                class="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-indigo-900 text-white flex items-center justify-center shadow-md border-2 border-white dark:border-zinc-900"
              >
                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </button>
            </div>
            <div>
              <div id="popover-greeting" class="font-bold text-sm text-slate-900 dark:text-white"></div>
              <div id="popover-role-label" class="text-[11px] text-indigo-700 dark:text-indigo-400 font-semibold"></div>
            </div>
            <button
              onclick="openManageAccountModal()"
              class="w-full py-2 px-4 rounded-full border border-slate-300 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-indigo-800 dark:text-indigo-300 transition"
            >
              Gerenciar sua Conta Elo Lume
            </button>
          </div>

          <!-- Troca Rápida de Contas -->
          <div class="py-2 space-y-1 max-h-40 overflow-y-auto" id="popover-accounts-list"></div>

          <div class="pt-2 border-t border-slate-100 dark:border-zinc-800 grid grid-cols-2 gap-2">
            <button
              onclick="openAuthModal('register')"
              class="py-2 px-3 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-[11px] font-semibold text-slate-700 dark:text-zinc-200 transition"
            >
              + Outra conta
            </button>
            <button
              onclick="logout()"
              class="py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 dark:text-rose-300 transition"
            >
              Sair
            </button>
          </div>
        </div>
      </div>
    </div>
  </aside>

  <!-- ===================================================================== -->
  <!-- COLUNA PRINCIPAL (HEADER + CONTEÚDO + FOOTER)                         -->
  <!-- ===================================================================== -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- HEADER SUPERIOR EQUILIBRADO -->
    <header class="sticky top-0 z-30 h-16 px-4 md:px-6 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-slate-200/90 dark:border-zinc-800 flex items-center justify-between gap-4">

      <!-- Esquerda: Botão Menu + Cartão de Identidade (Elo Lume + Desenvolvido por Raí Silva) -->
      <div class="flex items-center gap-3 shrink-0">
        <button
          onclick="handleMenuButtonClick()"
          aria-label="Abrir ou recolher menu"
          class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 transition"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <button
          onclick="navigateTo('vitrine')"
          class="flex items-center gap-2.5 text-left px-3 py-1.5 rounded-xl bg-slate-100/90 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-2xs transition focus:outline-none"
        >
          <div class="w-8 h-8 rounded-lg bg-indigo-900 dark:bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div class="flex flex-col">
            <span class="text-sm sm:text-base font-bold tracking-tight leading-none text-slate-900 dark:text-white">
              Elo Lume
            </span>
            <span class="text-[11px] font-normal leading-tight mt-0.5 text-slate-500 dark:text-zinc-400">
              Desenvolvido por Raí Silva
            </span>
          </div>
        </button>

        <!-- Separador visual entre a identidade da plataforma e os itens de navegação -->
        <div class="hidden lg:block h-7 w-px bg-slate-200 dark:bg-zinc-800 ml-1"></div>
      </div>

      <!-- Centro: Navegação Equilibrada -->
      <nav class="hidden lg:flex items-center justify-center flex-1 gap-5 xl:gap-6 text-xs xl:text-sm font-medium text-slate-600 dark:text-zinc-300">
        <button onclick="navigateTo('how-it-works')" class="whitespace-nowrap hover:text-indigo-800 dark:hover:text-indigo-400 transition">
          Como funciona
        </button>

        <button onclick="openQuemSomos()" class="whitespace-nowrap hover:text-indigo-800 dark:hover:text-indigo-400 transition">
          Quem Somos
        </button>

        <!-- Dropdown: Áreas de conhecimento -->
        <div class="relative">
          <button
            id="header-areas-trigger"
            onclick="toggleHeaderDropdown('areas', event)"
            class="flex items-center gap-1 whitespace-nowrap py-2 hover:text-indigo-800 dark:hover:text-indigo-400 transition"
          >
            <span>Áreas de conhecimento</span>
            <svg class="w-3.5 h-3.5 opacity-75" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
          <div
            id="header-areas-dropdown"
            class="hidden absolute left-0 top-full mt-1 w-64 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl p-2 z-40 max-h-80 overflow-y-auto"
          >
            <div id="header-areas-list" class="space-y-0.5"></div>
          </div>
        </div>

        <!-- Dropdown: Catálogo -->
        <div class="relative">
          <button
            id="header-catalog-trigger"
            onclick="toggleHeaderDropdown('catalog', event)"
            class="flex items-center gap-1 whitespace-nowrap py-2 hover:text-indigo-800 dark:hover:text-indigo-400 transition"
          >
            <span>Catálogo</span>
            <svg class="w-3.5 h-3.5 opacity-75" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
          <div
            id="header-catalog-dropdown"
            class="hidden absolute left-0 top-full mt-1 w-52 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl p-2 z-40 space-y-0.5"
          >
            <button onclick="closeAllHeaderDropdowns(); navigateTo('catalog');" class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800">Acervo Completo</button>
            <button onclick="closeAllHeaderDropdowns(); navigateTo('vitrine');" class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800">Obras em Destaque</button>
            <button onclick="closeAllHeaderDropdowns(); navigateTo('vitrine');" class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800">Mais Acessados & Lidos</button>
          </div>
        </div>

        <!-- Dropdown: Soluções -->
        <div class="relative">
          <button
            id="header-audiences-trigger"
            onclick="toggleHeaderDropdown('audiences', event)"
            class="flex items-center gap-1 whitespace-nowrap py-2 hover:text-indigo-800 dark:hover:text-indigo-400 transition"
          >
            <span>Soluções</span>
            <svg class="w-3.5 h-3.5 opacity-75" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
          <div
            id="header-audiences-dropdown"
            class="hidden absolute left-0 top-full mt-1 w-56 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl p-2 z-40 space-y-0.5"
          >
            <button onclick="closeAllHeaderDropdowns(); navigateTo('for-you');" class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800">Para você</button>
            <button onclick="closeAllHeaderDropdowns(); navigateTo('for-education');" class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800">Para instituições de ensino</button>
            <button onclick="closeAllHeaderDropdowns(); navigateTo('for-business');" class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800">Para empresas</button>
          </div>
        </div>

        <button onclick="navigateTo('blog')" class="whitespace-nowrap hover:text-indigo-800 dark:hover:text-indigo-400 transition">
          Blog
        </button>

        <button onclick="navigateTo('contact')" class="whitespace-nowrap hover:text-indigo-800 dark:hover:text-indigo-400 transition">
          Contato
        </button>
      </nav>

      <!-- Direita: Ações Rápidas (+ Publicar, Contratar e Tema) -->
      <div class="flex items-center gap-2.5 shrink-0">
        <button
          id="topbar-new-book-btn"
          onclick="openNewBookModal()"
          class="hidden px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold items-center gap-1.5 shadow-2xs transition"
        >
          <span>+ Publicar</span>
        </button>

        <button
          onclick="openContractModal()"
          class="inline-flex items-center px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:border-indigo-500 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition"
        >
          Contratar
        </button>

        <button
          onclick="toggleDarkMode()"
          aria-label="Alternar tema"
          class="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition"
        >
          <svg id="header-theme-icon" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        </button>
      </div>
    </header>

    <!-- =================================================================== -->
    <!-- ÁREA PRINCIPAL DAS TELAS                                            -->
    <!-- =================================================================== -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

      <!-- 1. VITRINE PRINCIPAL -->
      <section id="view-vitrine" class="space-y-8 fade-in">
        <!-- Direcionamento de Jornada -->
        <div class="bg-white dark:bg-zinc-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-1">
            <span class="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">Ecossistema Editorial Elo Lume</span>
            <h1 class="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Qual é o seu objetivo hoje na plataforma?
            </h1>
            <p class="text-xs text-slate-500 dark:text-zinc-400">
              Explore obras organizadas por área de conhecimento ou publique seu próprio livro capítulo por capítulo ou em PDF.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onclick="navigateTo('catalog')"
              class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-xs font-semibold text-slate-800 dark:text-zinc-100 transition"
            >
              Quero ler livros
            </button>
            <button
              onclick="handlePublishGoalClick()"
              class="px-4 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 text-white text-xs font-semibold shadow-xs transition"
            >
              Quero publicar livros
            </button>
          </div>
        </div>

        <!-- Busca e Filtros por Área -->
        <div class="space-y-3">
          <div class="relative">
            <svg class="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="vitrine-search-input"
              type="text"
              oninput="renderVitrine()"
              placeholder="Buscar por título, autor, ISBN ou área de conhecimento..."
              class="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs sm:text-sm outline-none focus:border-indigo-600 transition"
            />
          </div>
          <div id="vitrine-area-pills" class="flex items-center gap-2 overflow-x-auto pb-1"></div>
        </div>

        <!-- Bloco A: Obras em Destaque (Promovidas / Solicitadas) -->
        <div id="vitrine-featured-section" class="space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-serif font-bold text-lg sm:text-xl text-slate-900 dark:text-white">Obras em Destaque</h2>
              <p class="text-[11px] text-slate-500">Espaço editorial promovido solicitado pelos autores — identificado de forma transparente.</p>
            </div>
            <button onclick="openContractModal()" class="text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:underline">
              Solicitar destaque →
            </button>
          </div>
          <div id="vitrine-featured-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-5"></div>
        </div>

        <!-- Bloco B: Rankings Orgânicos Reais -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Métrica Orgânica de Visitas</span>
              <h2 class="font-serif font-bold text-lg text-slate-900 dark:text-white">Mais Acessados</h2>
            </div>
            <div id="vitrine-most-accessed" class="space-y-2.5"></div>
          </div>

          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Métrica Orgânica de Leitura</span>
              <h2 class="font-serif font-bold text-lg text-slate-900 dark:text-white">Mais Lidos</h2>
            </div>
            <div id="vitrine-most-read" class="space-y-2.5"></div>
          </div>
        </div>

        <!-- Bloco C: Acervo Publicado -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-serif font-bold text-lg sm:text-xl text-slate-900 dark:text-white">Acervo Publicado</h2>
            <button onclick="navigateTo('catalog')" class="text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:underline">
              Ver catálogo completo →
            </button>
          </div>
          <div id="vitrine-books-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"></div>
          <div id="vitrine-empty-state" class="hidden text-center py-12 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800">
            <p class="text-xs text-slate-500">Nenhuma obra encontrada para o filtro selecionado.</p>
          </div>
        </div>
      </section>

      <!-- 2. COMO FUNCIONA & QUEM SOMOS -->
      <section id="view-how-it-works" class="hidden space-y-8 fade-in">
        <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-zinc-800 space-y-6">
          <div class="max-w-3xl space-y-3">
            <span class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">Apresentação Institucional</span>
            <h1 class="font-serif text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              O que é a Elo Lume e como conectamos autores e leitores
            </h1>
            <p class="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
              A <strong>Elo Lume</strong> é uma plataforma digital de escrita, publicação estruturada e leitura acessível. Criada para dar autonomia total aos autores e oferecer uma experiência limpa, organizada e confortável aos leitores.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            <div class="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/70 space-y-2">
              <h3 class="font-serif font-bold text-base text-slate-900 dark:text-white">Nossa Proposta</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                Unificar em um único ambiente o estúdio privado de escrita por capítulos (ou envio de PDF pronto) e uma vitrine transparente onde cada obra encontra seus leitores.
              </p>
            </div>
            <div class="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/70 space-y-2">
              <h3 class="font-serif font-bold text-base text-slate-900 dark:text-white">Problema que Solucionamos</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                Autores independentes sofrem com ferramentas fragmentadas, falta de controle sobre rascunhos e barreiras para publicar. Leitores enfrentam interfaces poluídas e pouca acessibilidade.
              </p>
            </div>
            <div class="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/70 space-y-2">
              <h3 class="font-serif font-bold text-base text-slate-900 dark:text-white">Conexão Autor ↔ Leitor</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                Perfis rigorosamente separados: leitores acessam obras publicadas com métricas reais de leitura, enquanto autores gerenciam suas pastas de livros com segurança total.
              </p>
            </div>
          </div>
        </div>

        <!-- 8 Pilares Tecnológicos -->
        <div class="space-y-4">
          <div>
            <span class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">Arquitetura Tecnológica</span>
            <h2 class="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">Recursos e Diferenciais da Plataforma</h2>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">1. Qualidade de conteúdo</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Organização editorial por áreas de conhecimento, ficha completa com ISBN, editora, sinopse e sumário estruturado.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">2. Leitura em voz alta</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Conversão de texto em áudio diretamente no leitor para acompanhar capítulos ouvindo com conforto.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">3. Legibilidade</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Controle de tamanho de fonte, escolha entre tipografia serifada ou sem serifa e ajuste de espaçamento entre linhas.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">4. Inteligência artificial (IA)</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Arquitetura preparada para assistência inteligente à leitura, cálculo de tempo estimado e apoio estrutural ao autor.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">5. Acessibilidade</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Temas de papel claro, sépia, modo noturno e modo de Alto Contraste dedicados à inclusão visual.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">6. Interatividade</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Bloco de anotações pessoais do leitor integrado a cada capítulo e navegação dinâmica entre seções.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">7. Personalização</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Registro automático de progresso para retomar a leitura exatamente de onde parou, além de perfil personalizável.</p>
            </div>
            <div class="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <h3 class="font-bold text-sm text-indigo-900 dark:text-indigo-300">8. Facilidade de integração</h3>
              <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">Suporte nativo a documentos PDF, exportação de citação bibliográfica ABNT e estrutura pronta para instituições.</p>
            </div>
          </div>
        </div>

        <!-- Seção Quem Somos / Idealizador e Desenvolvedor -->
        <div id="quem-somos" class="bg-indigo-950 text-white rounded-3xl p-6 sm:p-10 space-y-4">
          <span class="text-xs font-bold uppercase tracking-wider text-indigo-300">Quem Somos · Idealização e Desenvolvimento</span>
          <h2 class="font-serif text-2xl sm:text-3xl font-bold">Criada e desenvolvida por Raí Silva</h2>
          <p class="text-xs sm:text-sm text-indigo-100/90 leading-relaxed max-w-3xl">
            A <strong>Elo Lume</strong> nasceu de uma necessidade real: durante a escrita do seu próprio livro, <strong>Raí Silva</strong> percebeu a falta de uma plataforma que unisse organização rigorosa de capítulos, proteção de rascunhos, leitura confortável e transparência na divulgação das obras.
          </p>
          <p class="text-xs sm:text-sm text-indigo-100/80 leading-relaxed max-w-3xl">
            Construída com arquitetura escalável, a plataforma evoluiu para acolher outros autores, leitores, instituições de ensino e empresas que valorizam o conhecimento bem estruturado.
          </p>
        </div>
      </section>

      <!-- 3. CATÁLOGO COMPLETO -->
      <section id="view-catalog" class="hidden space-y-6 fade-in">
        <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200 dark:border-zinc-800 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 class="font-serif text-2xl font-bold text-slate-900 dark:text-white">Catálogo Geral de Obras</h1>
              <p class="text-xs text-slate-500">Pesquise por título, autor ou ISBN e filtre por área de conhecimento ou editora.</p>
            </div>
            <span id="catalog-count-label" class="text-xs font-bold text-indigo-700 dark:text-indigo-400"></span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              id="catalog-search-input"
              type="text"
              oninput="renderCatalog()"
              placeholder="Pesquisar por título, autor ou ISBN..."
              class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none focus:border-indigo-600"
            />
            <select
              id="catalog-area-filter"
              onchange="renderCatalog()"
              class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none"
            ></select>
            <select
              id="catalog-publisher-filter"
              onchange="renderCatalog()"
              class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none"
            ></select>
          </div>
        </div>

        <div id="catalog-books-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"></div>
      </section>

      <!-- 4. PÁGINAS DE PÚBLICOS (PARA VOCÊ, INSTITUIÇÕES DE ENSINO, EMPRESAS) -->
      <section id="view-for-you" class="hidden space-y-6 fade-in">
        <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-zinc-800 space-y-5">
          <span class="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-400">Soluções · Para Você</span>
          <h1 class="font-serif text-2xl sm:text-3xl font-bold">Para Leitores e Autores Independentes</h1>
          <p class="text-sm text-slate-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
            Seja para organizar seus estudos pessoais com anotações por capítulo ou para escrever, revisar e publicar seu livro com autonomia, a Elo Lume oferece ferramentas completas sem burocracia.
          </p>
          <div class="flex flex-wrap gap-3">
            <button onclick="openAuthModal('register')" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Criar Conta Gratuita</button>
            <button onclick="navigateTo('catalog')" class="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 text-xs font-semibold">Explorar Acervo</button>
          </div>
        </div>
      </section>

      <section id="view-for-education" class="hidden space-y-6 fade-in">
        <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-zinc-800 space-y-5">
          <span class="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-400">Soluções · Instituições de Ensino</span>
          <h1 class="font-serif text-2xl sm:text-3xl font-bold">Publicação Docente, Leitura Assistida e Indexação por Área</h1>
          <p class="text-sm text-slate-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
            Estruture apostilas, livros acadêmicos e materiais didáticos organizados pelas 11 áreas de conhecimento, com leitura em voz alta, alto contraste e citação ABNT integrada para alunos e professores.
          </p>
          <button onclick="openContractModal()" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Solicitar Apresentação Institucional</button>
        </div>
      </section>

      <section id="view-for-business" class="hidden space-y-6 fade-in">
        <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-zinc-800 space-y-5">
          <span class="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-400">Soluções · Empresas</span>
          <h1 class="font-serif text-2xl sm:text-3xl font-bold">Acervos Corporativos, Manuais Técnicos e Playbooks</h1>
          <p class="text-sm text-slate-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
            Centralize a base de conhecimento da sua organização em livros digitais estruturados por capítulos ou PDFs indexados com marcadores de página para consulta rápida das equipes.
          </p>
          <button onclick="openContractModal()" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Falar com Consultoria Editorial</button>
        </div>
      </section>

      <!-- 5. BLOG -->
      <section id="view-blog" class="hidden space-y-6 fade-in">
        <div>
          <span class="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-400">Conteúdo & Bastidores</span>
          <h1 class="font-serif text-2xl sm:text-3xl font-bold">Blog Editorial Elo Lume</h1>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <article class="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200 dark:border-zinc-800 space-y-2.5">
            <span class="text-[10px] font-bold uppercase text-indigo-600">Processo Criativo</span>
            <h2 class="font-serif font-bold text-lg">Como estruturar um livro capítulo por capítulo sem perder o foco</h2>
            <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
              Dividir a escrita em unidades independentes permite validar ideias em rascunho antes de publicá-las ao público.
            </p>
          </article>
          <article class="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200 dark:border-zinc-800 space-y-2.5">
            <span class="text-[10px] font-bold uppercase text-emerald-600">Acessibilidade Digital</span>
            <h2 class="font-serif font-bold text-lg">A importância da tipografia, contraste e leitura em voz alta</h2>
            <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
              Recursos de legibilidade ampliam o alcance da leitura para estudantes e leitores em diferentes contextos do dia.
            </p>
          </article>
          <article class="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200 dark:border-zinc-800 space-y-2.5">
            <span class="text-[10px] font-bold uppercase text-amber-600">Transparência Editorial</span>
            <h2 class="font-serif font-bold text-lg">Por que separar obras promovidas de métricas orgânicas</h2>
            <p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
              Confiabilidade nasce quando o leitor sabe exatamente o que é destaque editorial e o que reflete acessos reais.
            </p>
          </article>
        </div>
      </section>

      <!-- 6. CONTATO -->
      <section id="view-contact" class="hidden space-y-6 fade-in">
        <div class="max-w-2xl mx-auto bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-zinc-800 space-y-5">
          <div>
            <span class="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-400">Fale Conosco</span>
            <h1 class="font-serif text-2xl font-bold">Entre em Contato com a Elo Lume</h1>
            <p class="text-xs text-slate-500 mt-1">Dúvidas sobre publicação, parcerias institucionais ou suporte técnico.</p>
          </div>
          <form onsubmit="submitContactForm(event)" class="space-y-4">
            <div>
              <label class="block text-xs font-bold mb-1">Seu Nome</label>
              <input type="text" required placeholder="Nome completo" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">E-mail</label>
              <input type="email" required placeholder="voce@exemplo.com" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold mb-1">Mensagem</label>
              <textarea rows="4" required placeholder="Como podemos ajudar?" class="w-full p-4 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none"></textarea>
            </div>
            <button type="submit" class="px-6 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Enviar Mensagem</button>
          </form>
        </div>
      </section>

      <!-- 7. ESTÚDIO DO AUTOR: MEUS LIVROS -->
      <section id="view-my-books" class="hidden space-y-6 fade-in">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span class="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-400">Estúdio de Escrita & Publicação</span>
            <h1 class="font-serif text-2xl font-bold text-slate-900 dark:text-white">Meus Livros</h1>
            <p class="text-xs text-slate-500">Apenas você tem acesso de edição às pastas e rascunhos das suas obras.</p>
          </div>
          <button onclick="openNewBookModal()" class="px-5 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 text-white text-xs font-semibold shadow-xs transition">
            + Novo Livro
          </button>
        </div>
        <div id="my-books-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"></div>
      </section>

      <!-- 8. PASTA DA OBRA (EDITOR DE CAPÍTULOS / MARCADORES PDF) -->
      <section id="view-book-folder" class="hidden fade-in"></section>

      <!-- 9. FICHA DA OBRA (CONSULTAR INFORMAÇÕES ANTES DA LEITURA) -->
      <section id="view-book-details" class="hidden fade-in"></section>

      <!-- 10. LEITOR EDITORIAL (E-READER) -->
      <section id="view-reader" class="hidden fade-in"></section>

    </main>

    <!-- FOOTER LIMPO -->
    <footer class="border-t border-slate-200/80 dark:border-zinc-800 py-5 px-6 text-center text-xs text-slate-500 dark:text-zinc-400">
      Plataforma Elo Lume
    </footer>
  </div>

  <!-- ===================================================================== -->
  <!-- MODAIS                                                                -->
  <!-- ===================================================================== -->

  <!-- Modal: Autenticação (Entrar / Criar Conta com Escolha de Perfil) -->
  <div id="auth-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-xs p-4">
    <div class="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full p-6 sm:p-7 border border-slate-200 dark:border-zinc-800 shadow-2xl space-y-5 fade-in">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="font-serif font-bold text-xl text-slate-900 dark:text-white">Acessar Elo Lume</h2>
          <p class="text-xs text-slate-500">Entre na sua conta ou crie um novo perfil.</p>
        </div>
        <button onclick="closeAuthModal()" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800">✕</button>
      </div>

      <div class="flex gap-2">
        <button id="auth-tab-login" type="button" onclick="switchAuthTab('login')" class="flex-1 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Entrar</button>
        <button id="auth-tab-register" type="button" onclick="switchAuthTab('register')" class="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-semibold">Criar Conta</button>
      </div>

      <form id="auth-form" data-mode="login" onsubmit="handleAuthSubmit(event)" class="space-y-3.5">
        <div id="auth-register-fields" class="hidden space-y-3">
          <div>
            <label class="block text-xs font-bold mb-1">Nome Completo</label>
            <input id="auth-name" type="text" placeholder="Seu nome" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Tipo de Perfil</label>
            <select id="auth-role" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none">
              <option value="reader">Leitor (Acesso à leitura e anotações)</option>
              <option value="author">Autor (Escrever, publicar e gerenciar livros)</option>
              <option value="reader-kids">Leitor Jovem / Criança (Leitura assistida)</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold mb-1">E-mail</label>
          <input id="auth-email" type="email" required placeholder="seu@email.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
        </div>

        <div>
          <label class="block text-xs font-bold mb-1">Senha</label>
          <input id="auth-password" type="password" required placeholder="••••••" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
        </div>

        <button id="auth-submit-btn" type="submit" class="w-full py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-xs font-semibold transition">
          Entrar na Plataforma
        </button>
      </form>

      <!-- Acesso Rápido de Demonstração -->
      <div class="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Acesso Rápido de Teste (1 clique):</div>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="quickDemoLogin('author-rai')" class="py-2 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[11px] font-semibold hover:bg-indigo-100 transition">
            Raí Silva (Autor)
          </button>
          <button type="button" onclick="quickDemoLogin('reader-demo')" class="py-2 px-3 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-[11px] font-semibold hover:bg-slate-200 transition">
            Lucas (Leitor)
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal: Novo Livro (Upload de Capa + Capítulos ou PDF) -->
  <div id="new-book-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
    <div class="bg-white dark:bg-zinc-900 rounded-3xl max-w-xl w-full p-6 sm:p-8 border border-slate-200 dark:border-zinc-800 shadow-2xl space-y-5 my-auto fade-in">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="font-serif font-bold text-xl text-slate-900 dark:text-white">Criar Novo Livro</h2>
          <p class="text-xs text-slate-500">Configure os dados da obra, envie a capa e escolha o formato.</p>
        </div>
        <button onclick="closeNewBookModal()" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800">✕</button>
      </div>

      <form onsubmit="createNewBook(event)" class="space-y-4">
        <div class="flex items-center gap-4">
          <div id="new-book-cover-preview" class="w-20 h-28 rounded-xl bg-indigo-950 text-white flex items-center justify-center text-[10px] text-center p-2 shrink-0 border border-slate-300 dark:border-zinc-700">
            Capa do Livro
          </div>
          <div class="space-y-1.5 flex-1">
            <label class="block text-xs font-bold">Imagem de Capa (Opcional)</label>
            <input type="file" accept="image/*" onchange="handleCoverUpload(event)" class="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-800 hover:file:bg-indigo-100" />
            <p class="text-[10px] text-slate-400">Formatos JPG, PNG ou WebP.</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1">Título do Livro *</label>
            <input id="new-book-title" type="text" required placeholder="Ex: A Jornada do Conhecimento" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Subtítulo</label>
            <input id="new-book-subtitle" type="text" placeholder="Opcional" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1">Área de Conhecimento</label>
            <select id="new-book-genre" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none"></select>
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Editora / Selo</label>
            <input id="new-book-publisher" type="text" placeholder="Ex: Edições Elo Lume" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">ISBN (Opcional)</label>
            <input id="new-book-isbn" type="text" placeholder="978-65-..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold mb-1">Sinopse *</label>
          <textarea id="new-book-synopsis" rows="2" required placeholder="Descreva sobre o que trata a obra..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none"></textarea>
        </div>

        <div class="space-y-2">
          <label class="block text-xs font-bold">Como deseja publicar o conteúdo?</label>
          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" onclick="setNewBookMode('chapters')" id="mode-btn-chapters" class="p-3 rounded-2xl border-2 border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-left">
              <div class="text-xs font-bold">Escrever por Capítulos</div>
              <div class="text-[10px] text-slate-500">Crie folhas na plataforma e publique aos poucos.</div>
            </button>
            <button type="button" onclick="setNewBookMode('pdf')" id="mode-btn-pdf" class="p-3 rounded-2xl border border-slate-200 dark:border-zinc-700 text-left">
              <div class="text-xs font-bold">Enviar PDF Pronto</div>
              <div class="text-[10px] text-slate-500">Suba o arquivo único e marque os capítulos.</div>
            </button>
          </div>
        </div>

        <div id="new-book-pdf-section" class="hidden p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-dashed border-slate-300 dark:border-zinc-700 space-y-2">
          <label class="block text-xs font-bold">Selecionar Arquivo PDF *</label>
          <input type="file" accept="application/pdf" onchange="handlePdfUpload(event)" class="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-900 file:text-white" />
          <div id="new-book-pdf-filename" class="text-[11px] text-indigo-600 font-semibold"></div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeNewBookModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">Cancelar</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Criar Pasta do Livro</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal: Gerenciar Sua Conta Elo Lume (Estilo Conta Google) -->
  <div id="manage-account-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
    <div class="bg-white dark:bg-zinc-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-slate-200 dark:border-zinc-800 shadow-2xl space-y-6 my-auto fade-in">
      <div class="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-4">
        <div>
          <h2 class="font-serif font-bold text-xl text-slate-900 dark:text-white">Gerenciar sua Conta Elo Lume</h2>
          <p class="text-xs text-slate-500">Foto de perfil, informações pessoais, endereços e segurança.</p>
        </div>
        <button onclick="closeManageAccountModal()" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800">✕</button>
      </div>

      <form onsubmit="saveAccountChanges(event)" class="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
        <!-- Seção Foto de Perfil -->
        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/70 dark:border-zinc-700/70 space-y-4">
          <div class="flex flex-col sm:flex-row items-center gap-4">
            <div id="acc-avatar-preview"></div>
            <div class="space-y-2 flex-1 text-center sm:text-left">
              <div class="text-xs font-bold">Foto de Perfil</div>
              <div class="flex flex-wrap justify-center sm:justify-start gap-2">
                <button type="button" onclick="selectAvatarTab('illustrations')" class="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-[11px] font-semibold">Ilustrações</button>
                <button type="button" onclick="selectAvatarTab('upload')" class="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-[11px] font-semibold">Galeria / Arquivo</button>
                <button type="button" onclick="selectAvatarTab('camera')" class="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-[11px] font-semibold">Tirar Foto</button>
              </div>
              <div class="pt-1">
                <label class="text-[10px] font-bold text-slate-400 block mb-1">Visibilidade da foto:</label>
                <select id="acc-photo-visibility" class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs outline-none">
                  <option value="public">Qualquer pessoa pode ver</option>
                  <option value="contacts">Apenas quem interage com você</option>
                </select>
              </div>
            </div>
          </div>

          <div id="avatar-panel-illustrations">
            <div id="acc-illustrations-grid" class="grid grid-cols-4 gap-2"></div>
          </div>

          <div id="avatar-panel-upload" class="hidden">
            <input type="file" accept="image/*" onchange="handleAvatarFileUpload(event)" class="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-900 file:text-white" />
          </div>

          <div id="avatar-panel-camera" class="hidden space-y-2 text-center">
            <video id="acc-camera-video" autoplay playsinline class="hidden w-44 h-44 mx-auto rounded-2xl object-cover bg-black"></video>
            <div class="flex justify-center gap-2">
              <button type="button" onclick="startCamera()" class="px-3.5 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Ligar Câmera</button>
              <button type="button" onclick="captureCameraPhoto()" class="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold">Capturar Foto</button>
            </div>
          </div>
        </div>

        <!-- Informações Básicas -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1">Nome Completo</label>
            <input id="acc-name" type="text" required class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">E-mail</label>
            <input id="acc-email" type="email" required class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Telefone</label>
            <input id="acc-phone" type="text" placeholder="(00) 00000-0000" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Data de Nascimento</label>
            <input id="acc-birthdate" type="date" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Gênero</label>
            <input id="acc-gender" type="text" placeholder="Ex: Masculino, Feminino, Prefiro não informar" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Idioma</label>
            <input id="acc-language" type="text" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
        </div>

        <!-- Endereços -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1">Endereço Residencial</label>
            <input id="acc-address-home" type="text" placeholder="Cidade, Estado" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Endereço Comercial</label>
            <input id="acc-address-work" type="text" placeholder="Escritório / Estúdio" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">Outro Endereço</label>
            <input id="acc-address-other" type="text" placeholder="Opcional" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
          </div>
        </div>

        <!-- Senha -->
        <div>
          <label class="block text-xs font-bold mb-1">Alterar Senha (deixe em branco para manter a atual)</label>
          <input id="acc-new-password" type="password" placeholder="Nova senha" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button type="button" onclick="closeManageAccountModal()" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">Cancelar</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Salvar Alterações</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal: Contratar / Solicitar Destaque -->
  <div id="contract-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-xs p-4">
    <div class="bg-white dark:bg-zinc-900 rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-slate-200 dark:border-zinc-800 shadow-2xl space-y-5 fade-in">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="font-serif font-bold text-xl text-slate-900 dark:text-white">Contratar & Solicitar Destaque</h2>
          <p class="text-xs text-slate-500">Para autores que desejam promover obras ou instituições parceiras.</p>
        </div>
        <button onclick="closeContractModal()" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800">✕</button>
      </div>

      <form onsubmit="submitContractRequest(event)" class="space-y-3.5">
        <div>
          <label class="block text-xs font-bold mb-1">Modalidade de Interesse</label>
          <select class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none">
            <option>Destaque de Obra na Vitrine Principal (Autor)</option>
            <option>Acervo Acadêmico para Instituição de Ensino</option>
            <option>Biblioteca Corporativa para Empresas</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Nome / Instituição</label>
          <input type="text" required placeholder="Seu nome ou organização" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">E-mail de Contato</label>
          <input type="email" required placeholder="contato@exemplo.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none" />
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Detalhes da Solicitação</label>
          <textarea rows="3" required placeholder="Informe o título da obra ou necessidade editorial..." class="w-full p-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeContractModal()" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">Cancelar</button>
          <button type="submit" class="px-5 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Enviar Solicitação</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal: Confirmação Customizada -->
  <div id="confirm-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-xs p-4">
    <div class="bg-white dark:bg-zinc-900 rounded-3xl max-w-sm w-full p-6 border border-slate-200 dark:border-zinc-800 shadow-2xl space-y-4">
      <h3 id="confirm-title" class="font-serif font-bold text-lg text-slate-900 dark:text-white">Confirmar Ação</h3>
      <p id="confirm-message" class="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed"></p>
      <div class="flex justify-end gap-2 pt-2">
        <button onclick="closeConfirmModal()" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">Cancelar</button>
        <button id="confirm-ok-btn" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold">Confirmar</button>
      </div>
    </div>
  </div>

  <!-- Container de Notificações Toast -->
  <div id="toast-container" class="fixed bottom-4 right-4 z-50 space-y-2 max-w-xs w-full pointer-events-none"></div>

  <!-- ===================================================================== -->
  <!-- SCRIPT PRINCIPAL — AUTOCONTIDO                                        -->
  <!-- ===================================================================== -->
  <script>
    const DB_STORAGE_KEY = 'elolume_data_v2';
    const SESSION_STORAGE_KEY = 'elolume_session_v1';
    const PROGRESS_STORAGE_KEY = 'elolume_progress_v1';
    const NOTES_STORAGE_KEY = 'elolume_notes_v1';
    const LEGACY_DB_KEYS = ['elolume_data_v1', 'eloliterario_data_v2'];
    const LEGACY_SESSION_KEY = 'eloliterario_session_v2';
    const PDF_IDB_NAME = 'EloLumePDFs';
    const PDF_STORE_NAME = 'pdfs';

    const KNOWLEDGE_AREAS = [
      'Direito',
      'Medicina e saúde',
      'Bem-estar',
      'Negócios e gestão',
      'Tecnologia',
      'Ciências exatas',
      'Artes e letras',
      'Línguas',
      'Engenharia',
      'Teologia',
      'Educação e outras áreas'
    ];

    const AVATAR_ILLUSTRATIONS = [
      {
        label: 'Leitor Clássico',
        svg: `<svg viewBox="0 0 80 80" class="w-full h-full"><rect width="80" height="80" fill="#312e81"/><circle cx="40" cy="30" r="14" fill="#fde68a"/><path d="M18 72c0-13 10-22 22-22s22 9 22 22" fill="#818cf8"/><rect x="28" y="48" width="24" height="16" rx="2" fill="#ffffff"/></svg>`
      },
      {
        label: 'Autora Criativa',
        svg: `<svg viewBox="0 0 80 80" class="w-full h-full"><rect width="80" height="80" fill="#065f46"/><circle cx="40" cy="30" r="14" fill="#fed7aa"/><path d="M18 72c0-13 10-22 22-22s22 9 22 22" fill="#34d399"/><circle cx="54" cy="24" r="5" fill="#fbbf24"/></svg>`
      },
      {
        label: 'Pesquisador',
        svg: `<svg viewBox="0 0 80 80" class="w-full h-full"><rect width="80" height="80" fill="#1e293b"/><circle cx="40" cy="30" r="14" fill="#e2e8f0"/><path d="M18 72c0-13 10-22 22-22s22 9 22 22" fill="#38bdf8"/><rect x="30" y="27" width="8" height="5" rx="1" stroke="#0f172a" stroke-width="2" fill="none"/><rect x="42" y="27" width="8" height="5" rx="1" stroke="#0f172a" stroke-width="2" fill="none"/></svg>`
      },
      {
        label: 'Horizonte Literário',
        svg: `<svg viewBox="0 0 80 80" class="w-full h-full"><rect width="80" height="80" fill="#7c2d12"/><circle cx="40" cy="32" r="15" fill="#fdba74"/><path d="M14 72c6-16 46-16 52 0" fill="#fb923c"/></svg>`
      }
    ];

    const SEED_DATA = {
      users: [
        {
          id: 'author-rai',
          name: 'Raí Silva',
          email: 'rai.silva@elolume.com.br',
          password: '123',
          role: 'author',
          avatarType: 'illustration',
          avatarValue: '0',
          photoVisibility: 'public',
          birthDate: '1995-05-15',
          gender: 'Masculino',
          language: 'Português (Brasil)',
          phone: '(11) 99999-0001',
          addressHome: 'São Paulo, SP',
          addressWork: 'Estúdio Elo Lume',
          addressOther: ''
        },
        {
          id: 'author-clara',
          name: 'Clara Mendes',
          email: 'clara.mendes@elolume.com.br',
          password: '123',
          role: 'author',
          avatarType: 'illustration',
          avatarValue: '1',
          photoVisibility: 'public',
          birthDate: '1992-08-22',
          gender: 'Feminino',
          language: 'Português (Brasil)',
          phone: '(21) 98888-1122',
          addressHome: 'Rio de Janeiro, RJ',
          addressWork: '',
          addressOther: ''
        },
        {
          id: 'reader-demo',
          name: 'Lucas Andrade',
          email: 'lucas.leitor@elolume.com.br',
          password: '123',
          role: 'reader',
          avatarType: 'illustration',
          avatarValue: '2',
          photoVisibility: 'contacts',
          birthDate: '1998-03-10',
          gender: 'Masculino',
          language: 'Português (Brasil)',
          phone: '',
          addressHome: '',
          addressWork: '',
          addressOther: ''
        }
      ],
      books: [
        {
          id: 'book-rai-1',
          authorId: 'author-rai',
          authorName: 'Raí Silva',
          title: 'As Arquiteturas do Invisível',
          subtitle: 'Ensaios sobre consciência, tempo e criação humana',
          genre: 'Artes e letras',
          publisher: 'Edições Elo Lume',
          isbn: '978-65-89012-01-4',
          synopsis: 'Uma travessia reflexiva sobre como ideias silenciosas ganham estrutura, atravessam o tempo e transformam a maneira como enxergamos a realidade.',
          coverDataUrl: '',
          coverGradient: 'from-indigo-950 via-slate-900 to-indigo-900',
          isFeatured: true,
          accessCount: 342,
          readCount: 218,
          contentType: 'chapters',
          chapters: [
            {
              id: 'ch-rai-1',
              title: 'Capítulo 1 — O Primeiro Traço no Silêncio',
              status: 'published',
              content: `Toda obra começa antes mesmo da primeira palavra ser registrada no papel ou na tela. Existe um espaço silencioso onde perguntas amadurecem e ganham contorno.\n\nQuando decidimos escrever, não estamos apenas organizando frases: estamos construindo uma ponte entre aquilo que percebemos por dentro e o olhar de quem vai nos ler do outro lado.`
            },
            {
              id: 'ch-rai-2',
              title: 'Capítulo 2 — A Memória como Território Vivo',
              status: 'published',
              content: `A memória não funciona como um arquivo rígido e imutável; ela se reorganiza cada vez que revisitamos uma experiência à luz do presente.\n\nPor isso, registrar ideias capítulo após capítulo permite acompanhar a própria evolução do pensamento.`
            },
            {
              id: 'ch-rai-3',
              title: 'Capítulo 3 — Rascunho em Desenvolvimento (Privado)',
              status: 'draft',
              content: `Notas privadas do autor para o terceiro capítulo. Leitores não visualizam este rascunho até a publicação oficial.`
            }
          ],
          pdfMarkers: []
        },
        {
          id: 'book-clara-1',
          authorId: 'author-clara',
          authorName: 'Clara Mendes',
          title: 'Arquitetura de Sistemas & Código Limpo',
          subtitle: 'Princípios práticos para engenharia de software moderna',
          genre: 'Tecnologia',
          publisher: 'Selo Horizonte Técnico',
          isbn: '978-65-89012-02-1',
          synopsis: 'Guia estruturado sobre boas práticas de arquitetura, modularização e qualidade de software escrito para estudantes e profissionais de tecnologia.',
          coverDataUrl: '',
          coverGradient: 'from-emerald-950 via-teal-900 to-slate-950',
          isFeatured: false,
          accessCount: 215,
          readCount: 134,
          contentType: 'chapters',
          chapters: [
            {
              id: 'ch-clara-1',
              title: 'Capítulo 1 — Fundamentos da Clareza Estrutural',
              status: 'published',
              content: `Projetar software duradouro exige antes de tudo clareza de domínio e separação bem definida de responsabilidades.\n\nQuando cada módulo cumpre um papel transparente, evoluir o sistema torna-se natural e previsível.`
            },
            {
              id: 'ch-clara-2',
              title: 'Capítulo 2 — Coesão, Acoplamento e Evolução Contínua',
              status: 'published',
              content: `Sistemas reais evoluem ao longo do tempo. Manter interfaces bem delimitadas permite adicionar novas funcionalidades sem comprometer o que já está em produção.`
            }
          ],
          pdfMarkers: []
        },
        {
          id: 'book-eng-1',
          authorId: 'author-rai',
          authorName: 'Raí Silva',
          title: 'Estruturas e Projetos na Engenharia Moderna',
          subtitle: 'Da concepção técnica à execução sustentável',
          genre: 'Engenharia',
          publisher: 'Edições Elo Lume',
          isbn: '978-65-89012-03-8',
          synopsis: 'Uma abordagem prática sobre planejamento de projetos de engenharia, análise de viabilidade, segurança operacional e inovação aplicada.',
          coverDataUrl: '',
          coverGradient: 'from-sky-950 via-slate-900 to-cyan-900',
          isFeatured: true,
          accessCount: 176,
          readCount: 108,
          contentType: 'chapters',
          chapters: [
            {
              id: 'ch-eng-1',
              title: 'Capítulo 1 — O Pensamento Sistêmico na Engenharia',
              status: 'published',
              content: `Todo projeto de engenharia nasce de um problema concreto que exige precisão, cálculo e responsabilidade social.\n\nAntes de qualquer traço ou especificação, compreender as restrições do ambiente define o sucesso da obra.`
            }
          ],
          pdfMarkers: []
        },
        {
          id: 'book-dir-1',
          authorId: 'author-clara',
          authorName: 'Clara Mendes',
          title: 'Direito Digital & Propriedade Intelectual na Era da Informação',
          subtitle: 'Proteção de obras autorais, dados e contratos digitais',
          genre: 'Direito',
          publisher: 'Selo Horizonte Técnico',
          isbn: '978-65-89012-04-5',
          synopsis: 'Estudo objetivo sobre direitos autorais em ambientes digitais, licenciamento de conteúdo, proteção de dados pessoais e segurança jurídica para criadores.',
          coverDataUrl: '',
          coverGradient: 'from-slate-900 via-zinc-900 to-amber-950',
          isFeatured: false,
          accessCount: 162,
          readCount: 97,
          contentType: 'chapters',
          chapters: [
            {
              id: 'ch-dir-1',
              title: 'Capítulo 1 — Autoria e Proteção de Obras Digitais',
              status: 'published',
              content: `A criação intelectual merece respaldo claro desde o primeiro rascunho. No ambiente digital, registrar a autoria e definir termos de acesso garante segurança tanto para quem escreve quanto para quem lê.`
            }
          ],
          pdfMarkers: []
        },
        {
          id: 'book-teo-1',
          authorId: 'author-rai',
          authorName: 'Raí Silva',
          title: 'Fundamentos da Teologia e o Sentido da Existência',
          subtitle: 'Diálogos entre fé, razão e história',
          genre: 'Teologia',
          publisher: 'Edições Elo Lume',
          isbn: '978-65-89012-05-2',
          synopsis: 'Uma investigação acessível sobre as grandes questões teológicas, a interpretação de textos clássicos e a busca humana por significado.',
          coverDataUrl: '',
          coverGradient: 'from-purple-950 via-indigo-950 to-slate-950',
          isFeatured: false,
          accessCount: 139,
          readCount: 84,
          contentType: 'chapters',
          chapters: [
            {
              id: 'ch-teo-1',
              title: 'Capítulo 1 — A Busca pelo Transcendente',
              status: 'published',
              content: `Ao longo dos séculos, a humanidade formulou perguntas fundamentais sobre origem, propósito e transcendência.\n\nEstudar teologia com rigor e abertura permite compreender raízes profundas da cultura e da espiritualidade.`
            }
          ],
          pdfMarkers: []
        }
      ]
    };

    let appData = loadAppData();
    let currentUser = loadSession();
    let readingProgress = loadReadingProgress();
    let readerNotes = loadReaderNotes();
    let confirmCallback = null;

    let uiState = {
      view: 'vitrine',
      selectedArea: 'all',
      sidebarCollapsed: false,
      darkMode: false,
      activeBookId: null,
      activeChapterId: null,
      newBookMode: 'chapters',
      newBookCoverDataUrl: '',
      newBookPdfBlob: null,
      readerFontSize: 'md',
      readerFontFamily: 'serif',
      readerLineSpacing: 'normal',
      readerTheme: 'paper',
      isSpeaking: false,
      currentPdfObjectUrl: null,
      cameraStream: null,
      selectedAvatarTab: 'illustrations',
      tempAvatarType: 'illustration',
      tempAvatarValue: '0'
    };

    // =========================================================================
    // PERSISTÊNCIA & INDEXEDDB
    // =========================================================================
    function loadAppData() {
      try {
        let raw = localStorage.getItem(DB_STORAGE_KEY);
        if (!raw) {
          for (const legacyKey of LEGACY_DB_KEYS) {
            const legacyRaw = localStorage.getItem(legacyKey);
            if (legacyRaw) {
              raw = legacyRaw;
              break;
            }
          }
        }
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.books)) {
            parsed.books.forEach(b => {
              if (typeof b.accessCount !== 'number') b.accessCount = 0;
              if (typeof b.readCount !== 'number') b.readCount = 0;
              if (typeof b.isFeatured !== 'boolean') b.isFeatured = false;
              if (!b.publisher) b.publisher = 'Publicação Independente';
              if (!b.isbn) b.isbn = '';
              if (b.genre === 'Educação') b.genre = 'Educação e outras áreas';
            });
            SEED_DATA.books.forEach(seedBook => {
              if (!parsed.books.some(b => b.id === seedBook.id)) {
                parsed.books.push(seedBook);
              }
            });
            localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(parsed));
            return parsed;
          }
        }
      } catch (e) {}
      return JSON.parse(JSON.stringify(SEED_DATA));
    }

    function saveAppData() {
      try {
        localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(appData));
      } catch (e) {}
    }

    function loadSession() {
      try {
        const userId = localStorage.getItem(SESSION_STORAGE_KEY) || localStorage.getItem(LEGACY_SESSION_KEY);
        if (!userId) return null;
        return appData.users.find(u => u.id === userId) || null;
      } catch (e) {
        return null;
      }
    }

    function saveSession(user) {
      currentUser = user;
      try {
        if (user) {
          localStorage.setItem(SESSION_STORAGE_KEY, user.id);
        } else {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch (e) {}
    }

    function loadReadingProgress() {
      try {
        return JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || '{}');
      } catch (e) {
        return {};
      }
    }

    function saveReadingProgress(bookId, chapterId) {
      if (!bookId || !chapterId) return;
      readingProgress[bookId] = { chapterId, updatedAt: Date.now() };
      try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(readingProgress));
      } catch (e) {}
    }

    function loadReaderNotes() {
      try {
        return JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY) || '{}');
      } catch (e) {
        return {};
      }
    }

    function saveReaderNote(bookId, chapterId, text) {
      const key = `${bookId}::${chapterId}`;
      readerNotes[key] = text;
      try {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(readerNotes));
      } catch (e) {}
    }

    function openPdfDb() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(PDF_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(PDF_STORE_NAME)) {
            db.createObjectStore(PDF_STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    async function savePdfBlob(bookId, blob) {
      try {
        const db = await openPdfDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(PDF_STORE_NAME, 'readwrite');
          tx.objectStore(PDF_STORE_NAME).put(blob, bookId);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      } catch (e) {
        return false;
      }
    }

    async function getPdfBlob(bookId) {
      try {
        const db = await openPdfDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(PDF_STORE_NAME, 'readonly');
          const req = tx.objectStore(PDF_STORE_NAME).get(bookId);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        return null;
      }
    }

    // =========================================================================
    // UTILITÁRIOS SEGUROS (ESCAPE, MARKDOWN PARSER, TOAST E CONFIRMAÇÃO)
    // =========================================================================
    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function renderMarkdownSafe(text) {
      const escaped = escapeHtml(text || '');
      const paragraphs = escaped.split(/\n{2,}/);
      return paragraphs.map(block => {
        const trimmed = block.trim();
        if (!trimmed) return '';
        if (trimmed.startsWith('## ')) {
          return `<h2>${trimmed.slice(3)}</h2>`;
        }
        if (trimmed.startsWith('&gt; ')) {
          return `<blockquote>${trimmed.slice(5).replace(/\n/g, '<br>')}</blockquote>`;
        }
        let html = trimmed
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>')
          .replace(/\n/g, '<br>');
        return `<p>${html}</p>`;
      }).join('');
    }

    function countWords(text) {
      const clean = (text || '').trim();
      return clean ? clean.split(/\s+/).length : 0;
    }

    function showToast(message, type = 'success') {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const toast = document.createElement('div');
      const bgClass = type === 'error'
        ? 'bg-rose-600 text-white'
        : 'bg-slate-900 dark:bg-zinc-800 text-white border border-slate-700';
      toast.className = `px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2.5 fade-in pointer-events-auto ${bgClass}`;
      toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 260);
      }, 3200);
    }

    function openConfirmModal(title, message, onConfirm) {
      const modal = document.getElementById('confirm-modal');
      if (!modal) {
        if (typeof onConfirm === 'function') onConfirm();
        return;
      }
      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-message').textContent = message;
      confirmCallback = onConfirm;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeConfirmModal() {
      const modal = document.getElementById('confirm-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
      confirmCallback = null;
    }

    // =========================================================================
    // MENU LATERAL, HEADER E TEMA
    // =========================================================================
    function handleMenuButtonClick() {
      if (window.innerWidth < 1024) {
        toggleMobileSidebar(true);
      } else {
        toggleSidebar();
      }
    }

    function toggleSidebar() {
      uiState.sidebarCollapsed = !uiState.sidebarCollapsed;
      const sidebar = document.getElementById('sidebar');
      if (!sidebar) return;
      sidebar.classList.toggle('sidebar-collapsed', uiState.sidebarCollapsed);
      if (uiState.sidebarCollapsed) {
        sidebar.classList.remove('w-72');
        sidebar.classList.add('w-20');
      } else {
        sidebar.classList.remove('w-20');
        sidebar.classList.add('w-72');
      }
    }

    function toggleMobileSidebar(open) {
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');
      if (!sidebar || !backdrop) return;
      if (open) {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
      } else {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
      }
    }

    function toggleDarkMode() {
      uiState.darkMode = !uiState.darkMode;
      document.documentElement.classList.toggle('dark', uiState.darkMode);
      const label = document.getElementById('sidebar-theme-label');
      if (label) label.textContent = uiState.darkMode ? 'Modo Claro' : 'Modo Escuro';
    }

    function renderAreasLists() {
      const headerList = document.getElementById('header-areas-list');
      if (headerList) {
        headerList.innerHTML = KNOWLEDGE_AREAS.map(area => `
          <button
            onclick="closeAllHeaderDropdowns(); filterByArea('${escapeHtml(area)}');"
            class="w-full px-3 py-2 rounded-xl text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 transition"
          >
            ${escapeHtml(area)}
          </button>
        `).join('');
      }

      const sidebarList = document.getElementById('sidebar-areas-list');
      if (sidebarList) {
        sidebarList.innerHTML = KNOWLEDGE_AREAS.map(area => `
          <button
            onclick="filterByArea('${escapeHtml(area)}')"
            class="w-full px-3 py-1.5 rounded-lg text-left text-[11px] font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800 truncate transition"
          >
            ${escapeHtml(area)}
          </button>
        `).join('');
      }

      const newBookSelect = document.getElementById('new-book-genre');
      if (newBookSelect) {
        newBookSelect.innerHTML = KNOWLEDGE_AREAS.map(area => `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`).join('');
      }

      const catalogAreaSelect = document.getElementById('catalog-area-filter');
      if (catalogAreaSelect) {
        catalogAreaSelect.innerHTML = `<option value="all">Todas as áreas</option>` +
          KNOWLEDGE_AREAS.map(area => `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`).join('');
      }
    }

    function filterByArea(area) {
      uiState.selectedArea = area || 'all';
      navigateTo('vitrine');
      toggleMobileSidebar(false);
    }

    function toggleHeaderDropdown(type, e) {
      if (e) e.stopPropagation();
      const areasDrop = document.getElementById('header-areas-dropdown');
      const audDrop = document.getElementById('header-audiences-dropdown');
      const catDrop = document.getElementById('header-catalog-dropdown');

      if (type === 'areas') {
        audDrop?.classList.add('hidden');
        catDrop?.classList.add('hidden');
        areasDrop?.classList.toggle('hidden');
      } else if (type === 'audiences') {
        areasDrop?.classList.add('hidden');
        catDrop?.classList.add('hidden');
        audDrop?.classList.toggle('hidden');
      } else if (type === 'catalog') {
        areasDrop?.classList.add('hidden');
        audDrop?.classList.add('hidden');
        catDrop?.classList.toggle('hidden');
      }
    }

    function closeAllHeaderDropdowns() {
      document.getElementById('header-areas-dropdown')?.classList.add('hidden');
      document.getElementById('header-audiences-dropdown')?.classList.add('hidden');
      document.getElementById('header-catalog-dropdown')?.classList.add('hidden');
    }

    function openQuemSomos() {
      navigateTo('how-it-works');
      toggleMobileSidebar(false);
      requestAnimationFrame(() => {
        const section = document.getElementById('quem-somos') || document.getElementById('view-how-it-works');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    function handlePublishGoalClick() {
      if (currentUser && currentUser.role === 'author') {
        navigateTo('my-books');
      } else {
        openAuthModal('register');
        switchAuthTab('register');
        const roleSelect = document.getElementById('auth-role');
        if (roleSelect) roleSelect.value = 'author';
      }
    }

    // =========================================================================
    // PERFIL, POPOVER E CONTA
    // =========================================================================
    function renderUserAvatarHtml(user, sizeClass = 'w-9 h-9 text-xs') {
      if (!user) return '';
      if (user.avatarType === 'image' && user.avatarValue) {
        return `<img src="${user.avatarValue}" alt="${escapeHtml(user.name)}" class="${sizeClass} rounded-full object-cover shrink-0 border border-slate-200 dark:border-zinc-700" />`;
      }
      if (user.avatarType === 'illustration') {
        const idx = parseInt(user.avatarValue || '0', 10);
        const illus = AVATAR_ILLUSTRATIONS[idx] || AVATAR_ILLUSTRATIONS[0];
        return `<div class="${sizeClass} rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-zinc-700">${illus.svg}</div>`;
      }
      const initials = (user.name || 'U').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
      return `<div class="${sizeClass} rounded-full bg-indigo-900 text-white font-bold flex items-center justify-center shrink-0">${initials}</div>`;
    }

    function syncAuthUI() {
      const loggedOutBox = document.getElementById('sidebar-auth-logged-out');
      const loggedInBox = document.getElementById('sidebar-auth-logged-in');
      const navNewBook = document.getElementById('nav-btn-new-book');
      const navStudio = document.getElementById('nav-item-studio');
      const topbarNewBookBtn = document.getElementById('topbar-new-book-btn');

      if (!currentUser) {
        loggedOutBox?.classList.remove('hidden');
        loggedInBox?.classList.add('hidden');
        navNewBook?.classList.add('hidden');
        navNewBook?.classList.remove('flex');
        navStudio?.classList.add('hidden');
        navStudio?.classList.remove('flex');
        topbarNewBookBtn?.classList.add('hidden');
        topbarNewBookBtn?.classList.remove('flex');
      } else {
        loggedOutBox?.classList.add('hidden');
        loggedInBox?.classList.remove('hidden');

        const isAuthor = currentUser.role === 'author';

        if (isAuthor) {
          navNewBook?.classList.remove('hidden');
          navNewBook?.classList.add('flex');
          navStudio?.classList.remove('hidden');
          navStudio?.classList.add('flex');
          topbarNewBookBtn?.classList.remove('hidden');
          topbarNewBookBtn?.classList.add('flex');
        } else {
          navNewBook?.classList.add('hidden');
          navNewBook?.classList.remove('flex');
          navStudio?.classList.add('hidden');
          navStudio?.classList.remove('flex');
          topbarNewBookBtn?.classList.add('hidden');
          topbarNewBookBtn?.classList.remove('flex');
        }

        document.getElementById('sidebar-user-avatar').innerHTML = renderUserAvatarHtml(currentUser, 'w-9 h-9 text-xs');
        document.getElementById('sidebar-user-name').textContent = currentUser.name;
        document.getElementById('sidebar-user-email').textContent = currentUser.email;
        document.getElementById('sidebar-user-role-badge').textContent = isAuthor ? 'Autor' : 'Leitor';

        document.getElementById('popover-email').textContent = currentUser.email;
        document.getElementById('popover-avatar').innerHTML = renderUserAvatarHtml(currentUser, 'w-16 h-16 text-lg mx-auto');
        document.getElementById('popover-greeting').textContent = `Olá, ${currentUser.name.split(' ')[0]}!`;
        document.getElementById('popover-role-label').textContent = isAuthor
          ? 'Conta de Autor · Estúdio Liberado'
          : currentUser.role === 'reader-kids'
            ? 'Conta de Leitor Jovem'
            : 'Conta de Leitor';

        const accountsList = document.getElementById('popover-accounts-list');
        if (accountsList) {
          const otherUsers = appData.users.filter(u => u.id !== currentUser.id);
          accountsList.innerHTML = otherUsers.map(u => `
            <button
              type="button"
              onclick="switchAccountFromPopover('${escapeHtml(u.id)}')"
              class="w-full p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 text-left transition"
            >
              ${renderUserAvatarHtml(u, 'w-7 h-7 text-[10px]')}
              <div class="min-w-0 flex-1">
                <div class="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">${escapeHtml(u.name)}</div>
                <div class="text-[10px] text-slate-400 truncate">${escapeHtml(u.email)}</div>
              </div>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-500">
                ${u.role === 'author' ? 'Autor' : 'Leitor'}
              </span>
            </button>
          `).join('');
        }
      }
    }

    function toggleProfilePopover(e) {
      if (e) e.stopPropagation();
      const pop = document.getElementById('profile-popover');
      if (pop) pop.classList.toggle('hidden');
    }

    function closeProfilePopover() {
      const pop = document.getElementById('profile-popover');
      if (pop) pop.classList.add('hidden');
    }

    function switchAccountFromPopover(userId) {
      const target = appData.users.find(u => u.id === userId);
      if (!target) return;
      saveSession(target);
      closeProfilePopover();
      syncAuthUI();
      showToast(`Conta alternada para ${target.name}`);
      if (uiState.view === 'my-books' || uiState.view === 'book-folder') {
        navigateTo(target.role === 'author' ? 'my-books' : 'vitrine');
      } else {
        navigateTo(uiState.view);
      }
    }

    function logout() {
      saveSession(null);
      closeProfilePopover();
      syncAuthUI();
      showToast('Você saiu da sua conta.');
      if (uiState.view === 'my-books' || uiState.view === 'book-folder') {
        navigateTo('vitrine');
      }
    }

    // =========================================================================
    // AUTENTICAÇÃO (MODAL ENTRAR / CRIAR CONTA)
    // =========================================================================
    function openAuthModal(mode = 'login') {
      const modal = document.getElementById('auth-modal');
      if (!modal) return;
      switchAuthTab(mode);
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeAuthModal() {
      const modal = document.getElementById('auth-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function switchAuthTab(mode) {
      const form = document.getElementById('auth-form');
      const regFields = document.getElementById('auth-register-fields');
      const tabLogin = document.getElementById('auth-tab-login');
      const tabReg = document.getElementById('auth-tab-register');
      const submitBtn = document.getElementById('auth-submit-btn');
      if (!form) return;

      form.dataset.mode = mode;
      if (mode === 'register') {
        regFields?.classList.remove('hidden');
        tabReg.className = 'flex-1 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold';
        tabLogin.className = 'flex-1 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-semibold';
        if (submitBtn) submitBtn.textContent = 'Criar Conta e Entrar';
      } else {
        regFields?.classList.add('hidden');
        tabLogin.className = 'flex-1 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold';
        tabReg.className = 'flex-1 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-semibold';
        if (submitBtn) submitBtn.textContent = 'Entrar na Plataforma';
      }
    }

    function handleAuthSubmit(e) {
      e.preventDefault();
      const mode = document.getElementById('auth-form').dataset.mode || 'login';
      const email = (document.getElementById('auth-email').value || '').trim().toLowerCase();
      const password = document.getElementById('auth-password').value || '';

      if (mode === 'login') {
        const user = appData.users.find(u => u.email.toLowerCase() === email && u.password === password);
        if (!user) {
          showToast('E-mail ou senha incorretos.', 'error');
          return;
        }
        saveSession(user);
        closeAuthModal();
        syncAuthUI();
        showToast(`Bem-vindo(a), ${user.name}!`);
        navigateTo(user.role === 'author' ? 'my-books' : 'vitrine');
      } else {
        const name = (document.getElementById('auth-name').value || '').trim();
        const role = document.getElementById('auth-role').value || 'reader';
        if (!name) {
          showToast('Informe seu nome completo.', 'error');
          return;
        }
        if (appData.users.some(u => u.email.toLowerCase() === email)) {
          showToast('Já existe uma conta com este e-mail.', 'error');
          return;
        }
        const newUser = {
          id: 'user-' + Date.now(),
          name,
          email,
          password,
          role,
          avatarType: 'illustration',
          avatarValue: role === 'author' ? '1' : '0',
          photoVisibility: 'public',
          birthDate: '',
          gender: '',
          language: 'Português (Brasil)',
          phone: '',
          addressHome: '',
          addressWork: '',
          addressOther: ''
        };
        appData.users.push(newUser);
        saveAppData();
        saveSession(newUser);
        closeAuthModal();
        syncAuthUI();
        showToast('Conta criada com sucesso!');
        navigateTo(role === 'author' ? 'my-books' : 'vitrine');
      }
    }

    function quickDemoLogin(userId) {
      const user = appData.users.find(u => u.id === userId);
      if (!user) return;
      saveSession(user);
      closeAuthModal();
      syncAuthUI();
      showToast(`Acesso rápido: ${user.name}`);
      navigateTo(user.role === 'author' ? 'my-books' : 'vitrine');
    }

    // =========================================================================
    // GERENCIAR CONTA ELO LUME
    // =========================================================================
    function openManageAccountModal() {
      if (!currentUser) return;
      closeProfilePopover();

      uiState.tempAvatarType = currentUser.avatarType || 'illustration';
      uiState.tempAvatarValue = currentUser.avatarValue || '0';

      document.getElementById('acc-name').value = currentUser.name || '';
      document.getElementById('acc-email').value = currentUser.email || '';
      document.getElementById('acc-phone').value = currentUser.phone || '';
      document.getElementById('acc-birthdate').value = currentUser.birthDate || '';
      document.getElementById('acc-gender').value = currentUser.gender || '';
      document.getElementById('acc-language').value = currentUser.language || 'Português (Brasil)';
      document.getElementById('acc-address-home').value = currentUser.addressHome || '';
      document.getElementById('acc-address-work').value = currentUser.addressWork || '';
      document.getElementById('acc-address-other').value = currentUser.addressOther || '';
      document.getElementById('acc-photo-visibility').value = currentUser.photoVisibility || 'public';
      document.getElementById('acc-new-password').value = '';

      renderAccountAvatarPreview();
      renderAvatarIllustrationsGrid();
      selectAvatarTab('illustrations');

      const modal = document.getElementById('manage-account-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeManageAccountModal() {
      stopCamera();
      const modal = document.getElementById('manage-account-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function renderAccountAvatarPreview() {
      const preview = document.getElementById('acc-avatar-preview');
      if (!preview || !currentUser) return;
      const tempUser = {
        ...currentUser,
        avatarType: uiState.tempAvatarType,
        avatarValue: uiState.tempAvatarValue
      };
      preview.innerHTML = renderUserAvatarHtml(tempUser, 'w-20 h-20 text-xl');
    }

    function renderAvatarIllustrationsGrid() {
      const grid = document.getElementById('acc-illustrations-grid');
      if (!grid) return;
      grid.innerHTML = AVATAR_ILLUSTRATIONS.map((item, idx) => `
        <button
          type="button"
          onclick="selectIllustrationAvatar('${idx}')"
          class="p-2 rounded-2xl border border-slate-200 dark:border-zinc-700 hover:border-indigo-600 flex flex-col items-center gap-1 transition"
        >
          <div class="w-12 h-12 rounded-full overflow-hidden">${item.svg}</div>
          <span class="text-[10px] font-medium truncate w-full text-center">${escapeHtml(item.label)}</span>
        </button>
      `).join('');
    }

    function selectIllustrationAvatar(idx) {
      uiState.tempAvatarType = 'illustration';
      uiState.tempAvatarValue = String(idx);
      renderAccountAvatarPreview();
    }

    function selectAvatarTab(tab) {
      uiState.selectedAvatarTab = tab;
      document.getElementById('avatar-panel-illustrations')?.classList.toggle('hidden', tab !== 'illustrations');
      document.getElementById('avatar-panel-upload')?.classList.toggle('hidden', tab !== 'upload');
      document.getElementById('avatar-panel-camera')?.classList.toggle('hidden', tab !== 'camera');
      if (tab !== 'camera') stopCamera();
    }

    function handleAvatarFileUpload(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        uiState.tempAvatarType = 'image';
        uiState.tempAvatarValue = reader.result;
        renderAccountAvatarPreview();
      };
      reader.readAsDataURL(file);
    }

    async function startCamera() {
      try {
        const video = document.getElementById('acc-camera-video');
        if (!video) return;
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        uiState.cameraStream = stream;
        video.srcObject = stream;
        video.classList.remove('hidden');
      } catch (err) {
        showToast('Não foi possível acessar a câmera neste navegador.', 'error');
      }
    }

    function stopCamera() {
      if (uiState.cameraStream) {
        uiState.cameraStream.getTracks().forEach(t => t.stop());
        uiState.cameraStream = null;
      }
      const video = document.getElementById('acc-camera-video');
      if (video) video.classList.add('hidden');
    }

    function captureCameraPhoto() {
      const video = document.getElementById('acc-camera-video');
      if (!video || !uiState.cameraStream) {
        showToast('Ligue a câmera antes de capturar.', 'error');
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, 240, 240);
      uiState.tempAvatarType = 'image';
      uiState.tempAvatarValue = canvas.toDataURL('image/jpeg', 0.85);
      renderAccountAvatarPreview();
      stopCamera();
      showToast('Foto capturada!');
    }

    function saveAccountChanges(e) {
      e.preventDefault();
      if (!currentUser) return;

      const idx = appData.users.findIndex(u => u.id === currentUser.id);
      if (idx === -1) return;

      const updated = {
        ...appData.users[idx],
        name: document.getElementById('acc-name').value.trim() || currentUser.name,
        email: document.getElementById('acc-email').value.trim() || currentUser.email,
        phone: document.getElementById('acc-phone').value.trim(),
        birthDate: document.getElementById('acc-birthdate').value,
        gender: document.getElementById('acc-gender').value.trim(),
        language: document.getElementById('acc-language').value.trim(),
        addressHome: document.getElementById('acc-address-home').value.trim(),
        addressWork: document.getElementById('acc-address-work').value.trim(),
        addressOther: document.getElementById('acc-address-other').value.trim(),
        photoVisibility: document.getElementById('acc-photo-visibility').value,
        avatarType: uiState.tempAvatarType,
        avatarValue: uiState.tempAvatarValue
      };

      const newPass = document.getElementById('acc-new-password').value;
      if (newPass && newPass.trim().length > 0) {
        updated.password = newPass.trim();
      }

      appData.users[idx] = updated;
      appData.books.forEach(b => {
        if (b.authorId === updated.id) b.authorName = updated.name;
      });
      saveAppData();
      saveSession(updated);
      syncAuthUI();
      closeManageAccountModal();
      showToast('Dados da conta atualizados com sucesso!');
    }

    // =========================================================================
    // NAVEGAÇÃO ENTRE TELAS
    // =========================================================================
    function navigateTo(viewName) {
      stopSpeech();
      closeAllHeaderDropdowns();
      closeProfilePopover();

      const allViews = [
        'vitrine',
        'how-it-works',
        'catalog',
        'for-you',
        'for-education',
        'for-business',
        'blog',
        'contact',
        'my-books',
        'book-folder',
        'book-details',
        'reader'
      ];

      if ((viewName === 'my-books' || viewName === 'book-folder') && (!currentUser || currentUser.role !== 'author')) {
        showToast('Acesso restrito a contas de Autor.', 'error');
        viewName = 'vitrine';
      }

      uiState.view = viewName;

      allViews.forEach(v => {
        const el = document.getElementById(`view-${v}`);
        if (el) el.classList.toggle('hidden', v !== viewName);
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (viewName === 'vitrine') renderVitrine();
      if (viewName === 'catalog') renderCatalog();
      if (viewName === 'my-books') renderMyBooks();
    }

    // =========================================================================
    // HELPERS DE EXIBIÇÃO DE LIVROS E CAPAS
    // =========================================================================
    function getPublicBooks() {
      return appData.books.filter(book => {
        if (book.contentType === 'pdf') return true;
        return Array.isArray(book.chapters) && book.chapters.some(ch => ch.status === 'published');
      });
    }

    function renderBookCoverHtml(book, sizeClass = 'w-24 h-36') {
      if (book.coverDataUrl) {
        return `<img src="${book.coverDataUrl}" alt="${escapeHtml(book.title)}" class="${sizeClass} rounded-xl object-cover shrink-0 book-mockup" />`;
      }
      const grad = book.coverGradient || 'from-indigo-950 via-slate-900 to-indigo-900';
      return `
        <div class="${sizeClass} rounded-xl bg-gradient-to-br ${grad} text-white p-3 flex flex-col justify-between shrink-0 book-mockup select-none">
          <div class="text-[9px] uppercase tracking-wider opacity-75 line-clamp-1">${escapeHtml(book.genre || 'Obra')}</div>
          <div class="font-serif font-bold text-xs leading-snug line-clamp-3">${escapeHtml(book.title)}</div>
          <div class="text-[9px] opacity-80 truncate">${escapeHtml(book.authorName)}</div>
        </div>
      `;
    }

    function renderBookCard(book) {
      const pubChapters = book.contentType === 'pdf'
        ? (book.pdfMarkers?.length || 1)
        : (book.chapters || []).filter(c => c.status === 'published').length;

      return `
        <article class="bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-slate-200/80 dark:border-zinc-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition flex gap-4 shadow-2xs">
          <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="shrink-0 focus:outline-none">
            ${renderBookCoverHtml(book, 'w-24 h-36')}
          </button>
          <div class="flex flex-col justify-between min-w-0 flex-1 space-y-2">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                  ${escapeHtml(book.genre)}
                </span>
                ${book.isFeatured ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Promovido</span>` : ''}
              </div>
              <h3 class="font-serif font-bold text-base text-slate-900 dark:text-white leading-snug line-clamp-2">
                <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="text-left hover:text-indigo-700 dark:hover:text-indigo-400">
                  ${escapeHtml(book.title)}
                </button>
              </h3>
              <p class="text-[11px] font-medium text-slate-500 dark:text-zinc-400">Por ${escapeHtml(book.authorName)}</p>
              <p class="text-xs text-slate-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">${escapeHtml(book.synopsis)}</p>
            </div>

            <div class="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span class="text-[10px] text-slate-400">
                ${book.contentType === 'pdf' ? 'Edição PDF' : `${pubChapters} cap. publicados`} · ${book.readCount} leituras
              </span>
              <button
                onclick="openBookDetails('${escapeHtml(book.id)}')"
                class="px-3.5 py-1.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 text-white text-[11px] font-semibold transition shrink-0"
              >
                Ver Obra
              </button>
            </div>
          </div>
        </article>
      `;
    }

    // =========================================================================
    // 1. VITRINE PRINCIPAL (DESTAQUES + RANKINGS + ACERVO)
    // =========================================================================
    function renderVitrine() {
      const searchInput = document.getElementById('vitrine-search-input');
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const publicBooks = getPublicBooks();

      const pillsContainer = document.getElementById('vitrine-area-pills');
      if (pillsContainer) {
        const allAreas = ['all', ...KNOWLEDGE_AREAS];
        pillsContainer.innerHTML = allAreas.map(area => {
          const active = uiState.selectedArea === area;
          const label = area === 'all' ? 'Todas as áreas' : area;
          return `
            <button
              onclick="uiState.selectedArea = '${escapeHtml(area)}'; renderVitrine();"
              class="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? 'bg-indigo-900 text-white dark:bg-indigo-600'
                  : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-indigo-400'
              }"
            >
              ${escapeHtml(label)}
            </button>
          `;
        }).join('');
      }

      const featuredBooks = publicBooks.filter(b => b.isFeatured);
      const featuredSection = document.getElementById('vitrine-featured-section');
      const featuredGrid = document.getElementById('vitrine-featured-grid');
      if (featuredSection && featuredGrid) {
        if (featuredBooks.length === 0) {
          featuredSection.classList.add('hidden');
        } else {
          featuredSection.classList.remove('hidden');
          featuredGrid.innerHTML = featuredBooks.map(book => `
            <div class="bg-gradient-to-br from-amber-50/80 via-white to-indigo-50/50 dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/30 rounded-3xl p-5 border border-amber-200/80 dark:border-amber-900/50 flex gap-4 shadow-2xs">
              <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="shrink-0">
                ${renderBookCoverHtml(book, 'w-24 h-36')}
              </button>
              <div class="flex flex-col justify-between min-w-0 flex-1 space-y-2">
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300">
                      Em Destaque · Espaço Promovido
                    </span>
                    <span class="text-[10px] text-slate-400">${escapeHtml(book.genre)}</span>
                  </div>
                  <h3 class="font-serif font-bold text-lg text-slate-900 dark:text-white leading-snug">
                    <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="text-left hover:underline">${escapeHtml(book.title)}</button>
                  </h3>
                  <p class="text-xs font-medium text-slate-500">Por ${escapeHtml(book.authorName)}</p>
                  <p class="text-xs text-slate-600 dark:text-zinc-300 line-clamp-2">${escapeHtml(book.synopsis)}</p>
                </div>
                <div class="flex justify-end">
                  <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="px-4 py-1.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">
                    Consultar Obra
                  </button>
                </div>
              </div>
            </div>
          `).join('');
        }
      }

      const mostAccessedEl = document.getElementById('vitrine-most-accessed');
      if (mostAccessedEl) {
        const sortedAccess = [...publicBooks].sort((a, b) => (b.accessCount || 0) - (a.accessCount || 0)).slice(0, 4);
        mostAccessedEl.innerHTML = sortedAccess.map((b, idx) => `
          <button
            onclick="openBookDetails('${escapeHtml(b.id)}')"
            class="w-full p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-zinc-800/70 flex items-center justify-between gap-3 text-left transition"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0">
                ${idx + 1}
              </span>
              <div class="min-w-0">
                <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(b.title)}</div>
                <div class="text-[10px] text-slate-500 truncate">${escapeHtml(b.authorName)} · ${escapeHtml(b.genre)}</div>
              </div>
            </div>
            <span class="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 shrink-0">${b.accessCount || 0} acessos</span>
          </button>
        `).join('');
      }

      const mostReadEl = document.getElementById('vitrine-most-read');
      if (mostReadEl) {
        const sortedRead = [...publicBooks].sort((a, b) => (b.readCount || 0) - (a.readCount || 0)).slice(0, 4);
        mostReadEl.innerHTML = sortedRead.map((b, idx) => `
          <button
            onclick="openBookDetails('${escapeHtml(b.id)}')"
            class="w-full p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-zinc-800/70 flex items-center justify-between gap-3 text-left transition"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0">
                ${idx + 1}
              </span>
              <div class="min-w-0">
                <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(b.title)}</div>
                <div class="text-[10px] text-slate-500 truncate">${escapeHtml(b.authorName)} · ${escapeHtml(b.genre)}</div>
              </div>
            </div>
            <span class="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">${b.readCount || 0} leituras</span>
          </button>
        `).join('');
      }

      const filtered = publicBooks.filter(b => {
        const matchArea = uiState.selectedArea === 'all' || b.genre === uiState.selectedArea;
        const matchQuery = !query ||
          (b.title || '').toLowerCase().includes(query) ||
          (b.authorName || '').toLowerCase().includes(query) ||
          (b.genre || '').toLowerCase().includes(query) ||
          (b.isbn || '').toLowerCase().includes(query);
        return matchArea && matchQuery;
      });

      const grid = document.getElementById('vitrine-books-grid');
      const empty = document.getElementById('vitrine-empty-state');
      if (grid && empty) {
        if (filtered.length === 0) {
          grid.innerHTML = '';
          empty.classList.remove('hidden');
        } else {
          empty.classList.add('hidden');
          grid.innerHTML = filtered.map(renderBookCard).join('');
        }
      }
    }

    // =========================================================================
    // 2. CATÁLOGO COMPLETO (PESQUISA POR TÍTULO, AUTOR, ISBN + ÁREA E EDITORA)
    // =========================================================================
    function renderCatalog() {
      const publicBooks = getPublicBooks();
      const pubSelect = document.getElementById('catalog-publisher-filter');
      if (pubSelect) {
        const currentPub = pubSelect.value || 'all';
        const publishers = [...new Set(publicBooks.map(b => b.publisher).filter(Boolean))];
        pubSelect.innerHTML = `<option value="all">Todas as editoras</option>` +
          publishers.map(p => `<option value="${escapeHtml(p)}" ${p === currentPub ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('');
      }

      const query = (document.getElementById('catalog-search-input')?.value || '').trim().toLowerCase();
      const area = document.getElementById('catalog-area-filter')?.value || 'all';
      const publisher = document.getElementById('catalog-publisher-filter')?.value || 'all';

      const filtered = publicBooks.filter(b => {
        const matchArea = area === 'all' || b.genre === area;
        const matchPub = publisher === 'all' || b.publisher === publisher;
        const matchQuery = !query ||
          (b.title || '').toLowerCase().includes(query) ||
          (b.authorName || '').toLowerCase().includes(query) ||
          (b.isbn || '').toLowerCase().includes(query);
        return matchArea && matchPub && matchQuery;
      });

      const countLabel = document.getElementById('catalog-count-label');
      if (countLabel) countLabel.textContent = `${filtered.length} obra(s) encontrada(s)`;

      const grid = document.getElementById('catalog-books-grid');
      if (grid) {
        grid.innerHTML = filtered.length > 0
          ? filtered.map(renderBookCard).join('')
          : `<div class="col-span-full text-center py-12 text-xs text-slate-500">Nenhuma obra corresponde aos filtros aplicados.</div>`;
      }
    }

    // =========================================================================
    // 3. FICHA DA OBRA
    // =========================================================================
    function openBookDetails(bookId) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book) return;

      book.accessCount = (book.accessCount || 0) + 1;
      saveAppData();

      uiState.activeBookId = book.id;
      navigateTo('book-details');

      const pubChapters = book.contentType === 'pdf'
        ? []
        : (book.chapters || []).filter(c => c.status === 'published');
      const savedProg = readingProgress[book.id];
      const hasProgress = savedProg && pubChapters.some(c => c.id === savedProg.chapterId);

      const container = document.getElementById('view-book-details');
      container.innerHTML = `
        <div class="space-y-6">
          <button onclick="navigateTo('vitrine')" class="text-xs font-semibold text-slate-500 hover:text-indigo-800 dark:hover:text-indigo-400">
            ← Voltar para a vitrine
          </button>

          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row gap-6 sm:gap-8">
            <div class="mx-auto md:mx-0 shrink-0">
              ${renderBookCoverHtml(book, 'w-40 h-56')}
            </div>

            <div class="flex-1 space-y-4">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                  ${escapeHtml(book.genre)}
                </span>
                ${book.isFeatured ? `<span class="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800">Obra Promovida</span>` : ''}
                <span class="text-xs text-slate-400">${book.accessCount} acessos · ${book.readCount} leituras</span>
              </div>

              <div>
                <h1 class="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">${escapeHtml(book.title)}</h1>
                ${book.subtitle ? `<p class="text-sm text-slate-500 mt-1">${escapeHtml(book.subtitle)}</p>` : ''}
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 text-xs">
                <div>
                  <span class="text-slate-400 block text-[10px] uppercase font-bold">Autor(a)</span>
                  <span class="font-semibold">${escapeHtml(book.authorName)}</span>
                </div>
                <div>
                  <span class="text-slate-400 block text-[10px] uppercase font-bold">Editora / Selo</span>
                  <span class="font-semibold">${escapeHtml(book.publisher || 'Independente')}</span>
                </div>
                <div>
                  <span class="text-slate-400 block text-[10px] uppercase font-bold">ISBN</span>
                  <span class="font-semibold">${escapeHtml(book.isbn || 'Não informado')}</span>
                </div>
              </div>

              <div class="space-y-1.5">
                <h2 class="text-xs font-bold uppercase tracking-wider text-slate-400">Sinopse</h2>
                <p class="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">${escapeHtml(book.synopsis)}</p>
              </div>

              <div class="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onclick="startReadingBook('${escapeHtml(book.id)}')"
                  class="px-6 py-3 rounded-2xl bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 text-white text-xs font-bold shadow-sm transition"
                >
                  ${hasProgress ? 'Continuar Leitura' : 'Iniciar Leitura'}
                </button>
                <button
                  onclick="copyAbntCitation('${escapeHtml(book.id)}')"
                  class="px-4 py-3 rounded-2xl border border-slate-200 dark:border-zinc-700 hover:border-indigo-500 text-xs font-semibold transition"
                >
                  Copiar Citação (ABNT)
                </button>
              </div>
            </div>
          </div>

          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-zinc-800 space-y-4">
            <h2 class="font-serif font-bold text-lg text-slate-900 dark:text-white">
              ${book.contentType === 'pdf' ? 'Índice e Marcadores da Edição PDF' : 'Sumário de Capítulos Publicados'}
            </h2>
            ${
              book.contentType === 'pdf'
                ? (book.pdfMarkers && book.pdfMarkers.length > 0
                    ? `<div class="divide-y divide-slate-100 dark:divide-zinc-800">${book.pdfMarkers.map(m => `
                        <button onclick="openReader('${escapeHtml(book.id)}', ${m.page || 1})" class="w-full py-3 flex items-center justify-between text-left hover:text-indigo-700 text-xs font-semibold">
                          <span>${escapeHtml(m.title)}</span>
                          <span class="text-slate-400">Página ${m.page || 1} →</span>
                        </button>
                      `).join('')}</div>`
                    : `<p class="text-xs text-slate-500">Documento PDF completo pronto para leitura contínua.</p>`)
                : `<div class="divide-y divide-slate-100 dark:divide-zinc-800">${pubChapters.map((ch, idx) => `
                    <button onclick="openReader('${escapeHtml(book.id)}', '${escapeHtml(ch.id)}')" class="w-full py-3 flex items-center justify-between text-left hover:text-indigo-700 text-xs font-semibold">
                      <span>${idx + 1}. ${escapeHtml(ch.title)}</span>
                      <span class="text-slate-400">${countWords(ch.content)} palavras · Ler →</span>
                    </button>
                  `).join('')}</div>`
            }
          </div>
        </div>
      `;
    }

    function copyAbntCitation(bookId) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book) return;
      const parts = (book.authorName || 'AUTOR').trim().split(' ');
      const lastName = parts[parts.length - 1].toUpperCase();
      const firstNames = parts.slice(0, -1).join(' ');
      const year = new Date().getFullYear();
      const citation = `${lastName}, ${firstNames}. ${book.title}${book.subtitle ? ': ' + book.subtitle : ''}. ${book.publisher || 'Elo Lume'}, ${year}. Disponível na Plataforma Elo Lume.`;

      const tempInput = document.createElement('textarea');
      tempInput.value = citation;
      document.body.appendChild(tempInput);
      tempInput.select();
      try {
        document.execCommand('copy');
        showToast('Referência ABNT copiada!');
      } catch (e) {
        showToast('Não foi possível copiar automaticamente.', 'error');
      }
      document.body.removeChild(tempInput);
    }

    function startReadingBook(bookId) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book) return;
      if (book.contentType === 'pdf') {
        openReader(book.id, 1);
        return;
      }
      const pubChapters = (book.chapters || []).filter(c => c.status === 'published');
      if (pubChapters.length === 0) {
        showToast('Esta obra ainda não possui capítulos publicados.', 'error');
        return;
      }
      const saved = readingProgress[book.id];
      const targetId = (saved && pubChapters.some(c => c.id === saved.chapterId))
        ? saved.chapterId
        : pubChapters[0].id;
      openReader(book.id, targetId);
    }

    // =========================================================================
    // 4. MÓDULO DE EXPERIÊNCIA DE LEITURA (E-READER)
    // =========================================================================
    async function openReader(bookId, chapterIdOrPage) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book) return;

      book.readCount = (book.readCount || 0) + 1;
      saveAppData();

      uiState.activeBookId = book.id;
      navigateTo('reader');

      const container = document.getElementById('view-reader');

      if (book.contentType === 'pdf') {
        const pageNum = typeof chapterIdOrPage === 'number' ? chapterIdOrPage : 1;
        const blob = await getPdfBlob(book.id);
        if (uiState.currentPdfObjectUrl) {
          URL.revokeObjectURL(uiState.currentPdfObjectUrl);
          uiState.currentPdfObjectUrl = null;
        }

        if (!blob) {
          container.innerHTML = `
            <div class="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-slate-200 dark:border-zinc-800 text-center space-y-3">
              <p class="text-sm font-bold">Arquivo PDF não encontrado no armazenamento local.</p>
              <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="px-4 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Voltar à Ficha</button>
            </div>
          `;
          return;
        }

        uiState.currentPdfObjectUrl = URL.createObjectURL(blob);
        container.innerHTML = `
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800">
              <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="text-xs font-semibold text-indigo-700 dark:text-indigo-400">← Ficha da Obra</button>
              <div class="font-serif font-bold text-sm truncate">${escapeHtml(book.title)} (Página ${pageNum})</div>
              <div class="flex gap-2">
                ${(book.pdfMarkers || []).map(m => `
                  <button onclick="openReader('${escapeHtml(book.id)}', ${m.page})" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 text-[11px] font-semibold">
                    ${escapeHtml(m.title)} (p.${m.page})
                  </button>
                `).join('')}
              </div>
            </div>
            <iframe src="${uiState.currentPdfObjectUrl}#page=${pageNum}" class="w-full h-[78vh] rounded-3xl border border-slate-200 dark:border-zinc-800 bg-white"></iframe>
          </div>
        `;
        return;
      }

      const pubChapters = (book.chapters || []).filter(c => c.status === 'published');
      const currentChapter = pubChapters.find(c => c.id === chapterIdOrPage) || pubChapters[0];
      if (!currentChapter) return;

      uiState.activeChapterId = currentChapter.id;
      saveReadingProgress(book.id, currentChapter.id);

      const currentIndex = pubChapters.findIndex(c => c.id === currentChapter.id);
      const prevChapter = currentIndex > 0 ? pubChapters[currentIndex - 1] : null;
      const nextChapter = currentIndex < pubChapters.length - 1 ? pubChapters[currentIndex + 1] : null;

      const themeClasses = {
        paper: 'bg-[#fdfbf7] text-slate-900 border-amber-200/70',
        sepia: 'bg-[#f4ecd8] text-[#433422] border-[#dcd0b3]',
        night: 'bg-zinc-900 text-zinc-100 border-zinc-800',
        contrast: 'bg-black text-yellow-300 border-yellow-400'
      };

      const fontSizeClasses = {
        sm: 'text-sm',
        md: 'text-base sm:text-lg',
        lg: 'text-lg sm:text-xl'
      };

      const lineSpacingClasses = {
        normal: 'leading-relaxed',
        relaxed: 'leading-loose'
      };

      const fontFamilyClass = uiState.readerFontFamily === 'serif' ? 'font-serif' : 'font-sans';
      const noteKey = `${book.id}::${currentChapter.id}`;
      const existingNote = readerNotes[noteKey] || '';
      const words = countWords(currentChapter.content);
      const readMinutes = Math.max(1, Math.ceil(words / 200));

      container.innerHTML = `
        <div class="max-w-4xl mx-auto space-y-5">
          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-4 border border-slate-200 dark:border-zinc-800 space-y-3 shadow-2xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                ← Ficha da Obra
              </button>
              <div class="text-xs font-bold text-slate-500">
                Capítulo ${currentIndex + 1} de ${pubChapters.length} · ~${readMinutes} min de leitura
              </div>
              <div class="flex items-center gap-1.5">
                <button onclick="toggleReadAloud()" class="px-3 py-1.5 rounded-xl bg-indigo-900 text-white text-[11px] font-semibold">
                  ${uiState.isSpeaking ? '⏹ Parar Voz' : '🔊 Ouvir Capítulo'}
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
              <div class="flex items-center gap-1">
                <span class="text-slate-400 mr-1">Papel:</span>
                <button onclick="setReaderOption('readerTheme','paper')" class="px-2.5 py-1 rounded-lg border ${uiState.readerTheme==='paper'?'border-indigo-600 font-bold':''}">Claro</button>
                <button onclick="setReaderOption('readerTheme','sepia')" class="px-2.5 py-1 rounded-lg border ${uiState.readerTheme==='sepia'?'border-indigo-600 font-bold':''}">Sépia</button>
                <button onclick="setReaderOption('readerTheme','night')" class="px-2.5 py-1 rounded-lg border ${uiState.readerTheme==='night'?'border-indigo-600 font-bold':''}">Noturno</button>
                <button onclick="setReaderOption('readerTheme','contrast')" class="px-2.5 py-1 rounded-lg border ${uiState.readerTheme==='contrast'?'border-yellow-500 font-bold':''}">Alto Contraste</button>
              </div>

              <div class="flex items-center gap-1">
                <span class="text-slate-400 mr-1">Texto:</span>
                <button onclick="setReaderOption('readerFontSize','sm')" class="px-2 py-1 rounded-lg border ${uiState.readerFontSize==='sm'?'border-indigo-600 font-bold':''}">A-</button>
                <button onclick="setReaderOption('readerFontSize','md')" class="px-2 py-1 rounded-lg border ${uiState.readerFontSize==='md'?'border-indigo-600 font-bold':''}">A</button>
                <button onclick="setReaderOption('readerFontSize','lg')" class="px-2 py-1 rounded-lg border ${uiState.readerFontSize==='lg'?'border-indigo-600 font-bold':''}">A+</button>
                <button onclick="setReaderOption('readerFontFamily', uiState.readerFontFamily==='serif'?'sans':'serif')" class="px-2.5 py-1 rounded-lg border">
                  ${uiState.readerFontFamily === 'serif' ? 'Serifada' : 'Sem Serifa'}
                </button>
                <button onclick="setReaderOption('readerLineSpacing', uiState.readerLineSpacing==='normal'?'relaxed':'normal')" class="px-2.5 py-1 rounded-lg border">
                  Espaço ${uiState.readerLineSpacing === 'normal' ? '1.5x' : '2.0x'}
                </button>
              </div>
            </div>
          </div>

          <article class="rounded-3xl p-6 sm:p-12 border shadow-sm transition-colors ${themeClasses[uiState.readerTheme]}">
            <div class="mb-6 pb-4 border-b border-current/15">
              <div class="text-xs uppercase tracking-wider opacity-70">${escapeHtml(book.title)}</div>
              <h1 class="font-serif text-2xl sm:text-3xl font-bold mt-1">${escapeHtml(currentChapter.title)}</h1>
            </div>
            <div id="reader-article-body" class="reader-prose ${fontFamilyClass} ${fontSizeClasses[uiState.readerFontSize]} ${lineSpacingClasses[uiState.readerLineSpacing]}">
              ${renderMarkdownSafe(currentChapter.content)}
            </div>
          </article>

          <div class="flex items-center justify-between gap-3">
            ${
              prevChapter
                ? `<button onclick="openReader('${escapeHtml(book.id)}', '${escapeHtml(prevChapter.id)}')" class="px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-semibold">← Capítulo Anterior</button>`
                : `<div></div>`
            }
            ${
              nextChapter
                ? `<button onclick="openReader('${escapeHtml(book.id)}', '${escapeHtml(nextChapter.id)}')" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Próximo Capítulo →</button>`
                : `<button onclick="openBookDetails('${escapeHtml(book.id)}')" class="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold">Concluir Leitura ✓</button>`
            }
          </div>

          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-zinc-800 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">Minhas Anotações neste Capítulo</h3>
              <span class="text-[10px] text-slate-400">Salvo automaticamente neste dispositivo</span>
            </div>
            <textarea
              rows="3"
              oninput="saveReaderNote('${escapeHtml(book.id)}', '${escapeHtml(currentChapter.id)}', this.value)"
              placeholder="Escreva suas reflexões, citações favoritas ou pontos de estudo sobre este capítulo..."
              class="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs outline-none focus:border-indigo-600"
            >${escapeHtml(existingNote)}</textarea>
          </div>
        </div>
      `;
    }

    function setReaderOption(key, value) {
      uiState[key] = value;
      if (uiState.activeBookId && uiState.activeChapterId) {
        const book = appData.books.find(b => b.id === uiState.activeBookId);
        if (book) {
          book.readCount = Math.max(0, (book.readCount || 1) - 1);
          openReader(uiState.activeBookId, uiState.activeChapterId);
        }
      }
    }

    function toggleReadAloud() {
      if (!('speechSynthesis' in window)) {
        showToast('Leitura em voz alta não suportada neste navegador.', 'error');
        return;
      }
      if (uiState.isSpeaking) {
        stopSpeech();
        return;
      }
      const bodyEl = document.getElementById('reader-article-body');
      if (!bodyEl) return;
      const utterance = new SpeechSynthesisUtterance(bodyEl.innerText);
      utterance.lang = 'pt-BR';
      utterance.onend = () => {
        uiState.isSpeaking = false;
      };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      uiState.isSpeaking = true;
      showToast('Leitura em voz alta iniciada.');
    }

    function stopSpeech() {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      uiState.isSpeaking = false;
    }

    // =========================================================================
    // 5. ESTÚDIO DO AUTOR (MEUS LIVROS, CRIAR OBRA, CAPÍTULOS E PDF)
    // =========================================================================
    function renderMyBooks() {
      if (!currentUser || currentUser.role !== 'author') return;
      const myBooks = appData.books.filter(b => b.authorId === currentUser.id);
      const grid = document.getElementById('my-books-grid');
      if (!grid) return;

      if (myBooks.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full bg-white dark:bg-zinc-900 rounded-3xl p-10 border border-slate-200 dark:border-zinc-800 text-center space-y-3">
            <p class="text-sm font-semibold">Você ainda não criou nenhum livro.</p>
            <button onclick="openNewBookModal()" class="px-5 py-2.5 rounded-xl bg-indigo-900 text-white text-xs font-semibold">+ Criar Meu Primeiro Livro</button>
          </div>
        `;
        return;
      }

      grid.innerHTML = myBooks.map(book => {
        const totalChapters = (book.chapters || []).length;
        const pubChapters = (book.chapters || []).filter(c => c.status === 'published').length;
        return `
          <div class="bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-slate-200 dark:border-zinc-800 flex gap-4">
            ${renderBookCoverHtml(book, 'w-24 h-36')}
            <div class="flex flex-col justify-between min-w-0 flex-1 space-y-2">
              <div class="space-y-1">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                  ${escapeHtml(book.genre)}
                </span>
                <h3 class="font-serif font-bold text-base text-slate-900 dark:text-white line-clamp-2">${escapeHtml(book.title)}</h3>
                <p class="text-[11px] text-slate-500">
                  ${book.contentType === 'pdf' ? 'Livro em PDF' : `${pubChapters}/${totalChapters} capítulos publicados`}
                </p>
                <p class="text-[11px] text-slate-400">${book.accessCount || 0} acessos · ${book.readCount || 0} leituras</p>
              </div>
              <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <button onclick="openBookFolder('${escapeHtml(book.id)}')" class="flex-1 py-2 px-3 rounded-xl bg-indigo-900 text-white text-xs font-semibold">
                  Abrir Pasta
                </button>
                <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="py-2 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">
                  Ficha
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function openNewBookModal() {
      if (!currentUser || currentUser.role !== 'author') {
        showToast('Entre com uma conta de Autor para publicar.', 'error');
        openAuthModal('register');
        return;
      }
      uiState.newBookMode = 'chapters';
      uiState.newBookCoverDataUrl = '';
      uiState.newBookPdfBlob = null;
      document.getElementById('new-book-cover-preview').innerHTML = 'Capa do Livro';
      document.getElementById('new-book-pdf-filename').textContent = '';
      setNewBookMode('chapters');

      const modal = document.getElementById('new-book-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeNewBookModal() {
      const modal = document.getElementById('new-book-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function setNewBookMode(mode) {
      uiState.newBookMode = mode;
      const btnCh = document.getElementById('mode-btn-chapters');
      const btnPdf = document.getElementById('mode-btn-pdf');
      const pdfSec = document.getElementById('new-book-pdf-section');

      if (mode === 'pdf') {
        btnPdf.className = 'p-3 rounded-2xl border-2 border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-left';
        btnCh.className = 'p-3 rounded-2xl border border-slate-200 dark:border-zinc-700 text-left';
        pdfSec.classList.remove('hidden');
      } else {
        btnCh.className = 'p-3 rounded-2xl border-2 border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-left';
        btnPdf.className = 'p-3 rounded-2xl border border-slate-200 dark:border-zinc-700 text-left';
        pdfSec.classList.add('hidden');
      }
    }

    function handleCoverUpload(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        uiState.newBookCoverDataUrl = reader.result;
        document.getElementById('new-book-cover-preview').innerHTML =
          `<img src="${reader.result}" class="w-full h-full object-cover rounded-xl" />`;
      };
      reader.readAsDataURL(file);
    }

    function handlePdfUpload(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      uiState.newBookPdfBlob = file;
      document.getElementById('new-book-pdf-filename').textContent = `Arquivo selecionado: ${file.name}`;
    }

    async function createNewBook(e) {
      e.preventDefault();
      if (!currentUser || currentUser.role !== 'author') return;

      const title = document.getElementById('new-book-title').value.trim();
      const subtitle = document.getElementById('new-book-subtitle').value.trim();
      const genre = document.getElementById('new-book-genre').value;
      const publisher = document.getElementById('new-book-publisher').value.trim() || 'Publicação Independente';
      const isbn = document.getElementById('new-book-isbn').value.trim();
      const synopsis = document.getElementById('new-book-synopsis').value.trim();

      if (uiState.newBookMode === 'pdf' && !uiState.newBookPdfBlob) {
        showToast('Selecione um arquivo PDF antes de criar.', 'error');
        return;
      }

      const bookId = 'book-' + Date.now();
      const newBook = {
        id: bookId,
        authorId: currentUser.id,
        authorName: currentUser.name,
        title,
        subtitle,
        genre,
        publisher,
        isbn,
        synopsis,
        coverDataUrl: uiState.newBookCoverDataUrl || '',
        coverGradient: 'from-indigo-950 via-slate-900 to-indigo-900',
        isFeatured: false,
        accessCount: 0,
        readCount: 0,
        contentType: uiState.newBookMode,
        chapters: uiState.newBookMode === 'chapters'
          ? [{
              id: 'ch-' + Date.now(),
              title: 'Capítulo 1',
              status: 'draft',
              content: ''
            }]
          : [],
        pdfMarkers: []
      };

      if (uiState.newBookMode === 'pdf' && uiState.newBookPdfBlob) {
        await savePdfBlob(bookId, uiState.newBookPdfBlob);
      }

      appData.books.unshift(newBook);
      saveAppData();
      closeNewBookModal();
      showToast('Pasta do livro criada!');
      openBookFolder(bookId);
    }

    function openBookFolder(bookId, selectedChapterId = null) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book || !currentUser || book.authorId !== currentUser.id) {
        showToast('Você só pode editar obras da sua própria conta.', 'error');
        return;
      }

      uiState.activeBookId = book.id;
      navigateTo('book-folder');

      const container = document.getElementById('view-book-folder');

      if (book.contentType === 'pdf') {
        container.innerHTML = `
          <div class="space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <button onclick="navigateTo('my-books')" class="text-xs font-semibold text-slate-500 hover:text-indigo-700">← Voltar aos Meus Livros</button>
              <div class="flex gap-2">
                <button onclick="toggleBookFeatured('${escapeHtml(book.id)}')" class="px-3.5 py-2 rounded-xl border border-amber-400 text-xs font-semibold">
                  ${book.isFeatured ? '★ Em Destaque na Vitrine' : '☆ Solicitar Destaque'}
                </button>
                <button onclick="openReader('${escapeHtml(book.id)}', 1)" class="px-4 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold">Visualizar PDF</button>
              </div>
            </div>

            <div class="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200 dark:border-zinc-800 space-y-4">
              <h1 class="font-serif text-xl font-bold">${escapeHtml(book.title)} — Marcadores de Capítulos no PDF</h1>
              <p class="text-xs text-slate-500">Adicione marcadores apontando para as páginas do seu PDF para facilitar a navegação dos leitores.</p>

              <form onsubmit="addPdfMarker(event, '${escapeHtml(book.id)}')" class="flex flex-wrap gap-2">
                <input id="pdf-marker-title" type="text" required placeholder="Nome do capítulo (ex: Capítulo 1 - Introdução)" class="flex-1 min-w-48 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs" />
                <input id="pdf-marker-page" type="number" min="1" required placeholder="Pág." class="w-24 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs" />
                <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-900 text-white text-xs font-semibold">+ Adicionar Marcador</button>
              </form>

              <div class="divide-y divide-slate-100 dark:divide-zinc-800">
                ${(book.pdfMarkers || []).map((m, idx) => `
                  <div class="py-2.5 flex items-center justify-between text-xs">
                    <span><strong>${escapeHtml(m.title)}</strong> — Página ${m.page}</span>
                    <button onclick="removePdfMarker('${escapeHtml(book.id)}', ${idx})" class="text-rose-600 font-semibold">Remover</button>
                  </div>
                `).join('') || `<p class="text-xs text-slate-400 py-3">Nenhum marcador cadastrado ainda.</p>`}
              </div>
            </div>
          </div>
        `;
        return;
      }

      const activeCh = book.chapters.find(c => c.id === selectedChapterId) || book.chapters[0];
      uiState.activeChapterId = activeCh ? activeCh.id : null;

      container.innerHTML = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <button onclick="navigateTo('my-books')" class="text-xs font-semibold text-slate-500 hover:text-indigo-700">← Voltar aos Meus Livros</button>
            <div class="flex flex-wrap gap-2">
              <button onclick="toggleBookFeatured('${escapeHtml(book.id)}')" class="px-3.5 py-2 rounded-xl border border-amber-400 text-xs font-semibold">
                ${book.isFeatured ? '★ Obra em Destaque' : '☆ Solicitar Destaque'}
              </button>
              <button onclick="openBookDetails('${escapeHtml(book.id)}')" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold">
                Ver Ficha Pública
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div class="lg:col-span-4 bg-white dark:bg-zinc-900 rounded-3xl p-5 border border-slate-200 dark:border-zinc-800 space-y-3 h-fit">
              <div class="flex items-center justify-between">
                <h2 class="font-serif font-bold text-base truncate">${escapeHtml(book.title)}</h2>
                <button onclick="addNewChapter('${escapeHtml(book.id)}')" class="px-3 py-1.5 rounded-xl bg-indigo-900 text-white text-[11px] font-semibold shrink-0">
                  + Novo Capítulo
                </button>
              </div>
              <div class="space-y-1.5">
                ${book.chapters.map((ch, idx) => `
                  <button
                    onclick="openBookFolder('${escapeHtml(book.id)}', '${escapeHtml(ch.id)}')"
                    class="w-full p-3 rounded-2xl text-left transition flex items-center justify-between gap-2 ${
                      activeCh && activeCh.id === ch.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-700'
                        : 'hover:bg-slate-50 dark:hover:bg-zinc-800/60 border border-transparent'
                    }"
                  >
                    <div class="min-w-0">
                      <div class="text-xs font-bold truncate">${idx + 1}. ${escapeHtml(ch.title)}</div>
                      <div class="text-[10px] text-slate-400">${countWords(ch.content)} palavras</div>
                    </div>
                    <span class="text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      ch.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }">
                      ${ch.status === 'published' ? 'Publicado' : 'Rascunho'}
                    </span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="lg:col-span-8 bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-slate-200 dark:border-zinc-800 space-y-4">
              ${
                activeCh
                  ? `
                    <div class="space-y-3">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Status atual: ${activeCh.status === 'published' ? 'Visível para Leitores' : 'Rascunho Privado (Só você vê)'}
                        </span>
                        <button onclick="confirmDeleteChapter('${escapeHtml(book.id)}', '${escapeHtml(activeCh.id)}')" class="text-[11px] font-semibold text-rose-600 hover:underline">
                          Excluir capítulo
                        </button>
                      </div>

                      <input
                        id="editor-chapter-title"
                        type="text"
                        value="${escapeHtml(activeCh.title)}"
                        placeholder="Título do capítulo ou página"
                        class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 font-serif font-bold text-base outline-none focus:border-indigo-600"
                      />

                      <textarea
                        id="editor-chapter-content"
                        rows="14"
                        placeholder="Escreva o conteúdo deste capítulo aqui..."
                        class="w-full p-4 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 font-serif text-sm leading-relaxed outline-none focus:border-indigo-600"
                      >${escapeHtml(activeCh.content)}</textarea>

                      <div class="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                        <button
                          onclick="saveChapter('${escapeHtml(book.id)}', '${escapeHtml(activeCh.id)}', 'draft')"
                          class="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-zinc-800"
                        >
                          Salvar Rascunho Privado
                        </button>
                        <button
                          onclick="saveChapter('${escapeHtml(book.id)}', '${escapeHtml(activeCh.id)}', 'published')"
                          class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold shadow-xs"
                        >
                          Publicar Capítulo na Vitrine
                        </button>
                      </div>
                    </div>
                  `
                  : `<p class="text-xs text-slate-500">Clique em "+ Novo Capítulo" para começar a escrever.</p>`
              }
            </div>
          </div>
        </div>
      `;
    }

    function addNewChapter(bookId) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book || !currentUser || book.authorId !== currentUser.id) return;
      const newCh = {
        id: 'ch-' + Date.now(),
        title: `Capítulo ${book.chapters.length + 1}`,
        status: 'draft',
        content: ''
      };
      book.chapters.push(newCh);
      saveAppData();
      openBookFolder(book.id, newCh.id);
      showToast('Nova folha criada na pasta do livro.');
    }

    function saveChapter(bookId, chapterId, status) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book || !currentUser || book.authorId !== currentUser.id) return;
      const ch = book.chapters.find(c => c.id === chapterId);
      if (!ch) return;

      ch.title = document.getElementById('editor-chapter-title').value.trim() || ch.title;
      ch.content = document.getElementById('editor-chapter-content').value;
      ch.status = status;
      saveAppData();
      openBookFolder(book.id, ch.id);
      showToast(status === 'published' ? 'Capítulo publicado aos leitores!' : 'Rascunho salvo com segurança.');
    }

    function confirmDeleteChapter(bookId, chapterId) {
      openConfirmModal(
        'Excluir Capítulo',
        'Tem certeza que deseja excluir permanentemente esta folha do livro?',
        () => {
          const book = appData.books.find(b => b.id === bookId);
          if (!book) return;
          book.chapters = book.chapters.filter(c => c.id !== chapterId);
          saveAppData();
          openBookFolder(book.id);
          showToast('Capítulo excluído.');
        }
      );
    }

    function addPdfMarker(e, bookId) {
      e.preventDefault();
      const book = appData.books.find(b => b.id === bookId);
      if (!book) return;
      const title = document.getElementById('pdf-marker-title').value.trim();
      const page = parseInt(document.getElementById('pdf-marker-page').value, 10) || 1;
      book.pdfMarkers = book.pdfMarkers || [];
      book.pdfMarkers.push({ title, page });
      saveAppData();
      openBookFolder(book.id);
      showToast('Marcador adicionado ao PDF.');
    }

    function removePdfMarker(bookId, idx) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book || !book.pdfMarkers) return;
      book.pdfMarkers.splice(idx, 1);
      saveAppData();
      openBookFolder(book.id);
    }

    function toggleBookFeatured(bookId) {
      const book = appData.books.find(b => b.id === bookId);
      if (!book) return;
      book.isFeatured = !book.isFeatured;
      saveAppData();
      openBookFolder(book.id, uiState.activeChapterId);
      showToast(book.isFeatured ? 'Obra marcada como Destaque Promovido na vitrine.' : 'Destaque removido.');
    }

    // =========================================================================
    // 6. CONTRATAR & CONTATO
    // =========================================================================
    function openContractModal() {
      const modal = document.getElementById('contract-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
    }

    function closeContractModal() {
      const modal = document.getElementById('contract-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    }

    function submitContractRequest(e) {
      e.preventDefault();
      e.target.reset();
      closeContractModal();
      showToast('Solicitação enviada! Nossa equipe editorial retornará em breve.');
    }

    function submitContactForm(e) {
      e.preventDefault();
      e.target.reset();
      showToast('Mensagem recebida com sucesso!');
    }

    // =========================================================================
    // INICIALIZAÇÃO
    // =========================================================================
    document.addEventListener('DOMContentLoaded', () => {
      const okBtn = document.getElementById('confirm-ok-btn');
      if (okBtn) {
        okBtn.addEventListener('click', () => {
          if (typeof confirmCallback === 'function') confirmCallback();
          closeConfirmModal();
        });
      }

      document.addEventListener('click', () => {
        closeAllHeaderDropdowns();
        closeProfilePopover();
      });

      document.getElementById('profile-popover')?.addEventListener('click', e => e.stopPropagation());

      renderAreasLists();
      syncAuthUI();
      navigateTo('vitrine');
    });
  </script>
</body>
</html>
