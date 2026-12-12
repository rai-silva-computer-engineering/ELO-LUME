<!DOCTYPE html>
<html lang="pt-BR" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Núcleo 01 — Tecnologia, Engenharia e Inovação | Elo Lume</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com/3.4.17"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif']
          }
        }
      }
    };
  </script>
  <style>
    :root {
      --bg-deep: #040914;
      --bg-panel: rgba(10, 20, 42, 0.78);
      --border-glow: rgba(56, 189, 248, 0.22);
      --accent-cyan: #38bdf8;
      --accent-blue: #2563eb;
    }

    body {
      font-family: 'Inter', system-ui, sans-serif;
      background-color: var(--bg-deep);
      background-image:
        radial-gradient(circle at 12% 15%, rgba(37, 99, 235, 0.16), transparent 36%),
        radial-gradient(circle at 85% 18%, rgba(56, 189, 248, 0.14), transparent 38%),
        radial-gradient(circle at 10% 88%, rgba(14, 165, 233, 0.14), transparent 32%);
      color: #f1f5f9;
      min-height: 100vh;
    }

    .glass-card {
      background: linear-gradient(160deg, rgba(13, 25, 52, 0.86) 0%, rgba(7, 14, 30, 0.92) 100%);
      border: 1px solid rgba(56, 189, 248, 0.18);
      box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(12px);
    }

    .glass-card:hover {
      border-color: rgba(56, 189, 248, 0.42);
      box-shadow: 0 12px 34px -10px rgba(14, 165, 233, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }

    .subarea-card {
      background: linear-gradient(135deg, rgba(15, 29, 58, 0.85), rgba(8, 17, 36, 0.92));
      border: 1px solid rgba(56, 189, 248, 0.2);
      transition: all 0.2s ease;
    }

    .subarea-card:hover {
      border-color: rgba(56, 189, 248, 0.55);
      transform: translateY(-2px);
      box-shadow: 0 8px 24px -6px rgba(56, 189, 248, 0.25);
    }

    .hero-glow-btn {
      background: linear-gradient(90deg, #1d4ed8 0%, #0284c7 100%);
      box-shadow: 0 0 22px rgba(14, 165, 233, 0.45);
    }

    .hero-glow-btn:hover {
      background: linear-gradient(90deg, #2563eb 0%, #0ea5e9 100%);
      box-shadow: 0 0 28px rgba(56, 189, 248, 0.65);
    }

    .sidebar-glass {
      background: linear-gradient(180deg, rgba(6, 13, 28, 0.96) 0%, rgba(4, 9, 20, 0.98) 100%);
      border-right: 1px solid rgba(56, 189, 248, 0.14);
    }

    .custom-scroll::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .custom-scroll::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scroll::-webkit-scrollbar-thumb {
      background: rgba(56, 189, 248, 0.25);
      border-radius: 9999px;
    }

    @keyframes fadeSlideUp {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-in {
      animation: fadeSlideUp 0.22s ease-out forwards;
    }
  </style>
</head>
<body class="flex overflow-x-hidden">

  <!-- Backdrop Mobile -->
  <div id="mobile-backdrop" class="fixed inset-0 bg-black/70 z-40 hidden lg:hidden backdrop-blur-xs"></div>

  <!-- ===================================================================== -->
  <!-- COMPONENTE: SIDEBAR (Navegação Independente do Núcleo 01)             -->
  <!-- ===================================================================== -->
  <aside id="app-sidebar" class="sidebar-glass fixed lg:sticky top-0 left-0 z-50 h-screen w-64 flex flex-col justify-between p-4 transition-transform duration-200 -translate-x-full lg:translate-x-0 shrink-0">
    <div class="space-y-6">
      <!-- Marca -->
      <div class="flex items-center justify-between gap-2 px-1">
        <button id="brand-home-btn" class="flex items-center gap-2.5 text-left focus:outline-none">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <div class="text-sm font-extrabold tracking-wide text-white leading-none">ELO LUMI</div>
            <div class="text-[10px] text-sky-300/80 mt-0.5">Conhecimento que transforma</div>
          </div>
        </button>
        <button id="close-mobile-sidebar" class="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800/70" aria-label="Fechar menu">✕</button>
      </div>

      <!-- Menu Principal -->
      <nav id="sidebar-nav" class="space-y-1.5 text-xs font-medium"></nav>
    </div>

    <!-- Card Inferior da Sidebar -->
    <div class="rounded-2xl p-4 bg-gradient-to-b from-slate-900/90 to-sky-950/50 border border-sky-400/25 text-center space-y-2.5 shadow-lg">
      <div class="w-11 h-11 mx-auto rounded-full bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.28)]">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      </div>
      <div class="text-xs font-bold tracking-wider text-white">ELO LUMI</div>
      <p class="text-[11px] text-slate-300/85 leading-relaxed">
        Uma plataforma para uma mente mais forte e consciente.
      </p>
    </div>
  </aside>

  <!-- ===================================================================== -->
  <!-- ÁREA PRINCIPAL (Header + Views Modulares)                             -->
  <!-- ===================================================================== -->
  <div class="flex-1 flex flex-col min-w-0">

    <!-- COMPONENTE: HEADER -->
    <header class="sticky top-0 z-30 h-16 px-4 lg:px-6 bg-[#050c1d]/85 backdrop-blur-md border-b border-sky-500/15 flex items-center justify-between gap-4">
      <div class="flex items-center gap-3 flex-1 max-w-2xl">
        <button id="open-mobile-sidebar" class="lg:hidden p-2 rounded-xl bg-slate-900/80 border border-sky-500/20 text-slate-200" aria-label="Abrir menu">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div class="relative flex-1">
          <svg class="w-4 h-4 text-sky-400/75 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            id="global-search-input"
            type="text"
            placeholder="Pesquisar em Tecnologia, Engenharia e Inovação..."
            class="w-full pl-10 pr-9 py-2 rounded-full bg-[#0b1630]/90 border border-sky-400/20 focus:border-sky-400/60 text-xs sm:text-sm text-slate-100 placeholder-slate-400 outline-none transition"
          />
          <button id="clear-search-btn" class="hidden absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs">✕</button>
        </div>
      </div>

      <!-- Direita: Notificações + Avatar -->
      <div class="flex items-center gap-3 relative">
        <div class="relative">
          <button id="notif-toggle-btn" class="p-2 rounded-full bg-[#0b1630] border border-sky-400/20 hover:border-sky-400/50 text-slate-200 relative transition" aria-label="Notificações">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span id="notif-badge" class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">3</span>
          </button>

          <div id="notif-popover" class="hidden absolute right-0 mt-2 w-72 rounded-2xl glass-card p-3.5 z-40 space-y-2.5 animate-in">
            <div class="flex items-center justify-between border-b border-sky-500/15 pb-2">
              <span class="text-xs font-bold text-white">Atualizações do Núcleo 01</span>
              <button id="mark-notif-read-btn" class="text-[10px] text-sky-400 hover:underline">Limpar</button>
            </div>
            <div id="notif-list" class="space-y-2 text-[11px] text-slate-300"></div>
          </div>
        </div>

        <button id="profile-pill-btn" class="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-[#0b1630] border border-sky-400/25 hover:border-sky-400/50 transition">
          <img src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAeAB4DASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8x2MhPzda7r4FXdnp/wAYvBt7qDqlvFrNtvZugy2AfzIrhSxPb8+tIsk0bCSJ2R0IZWBwQRyCCOe1es9U0jkU3e7P2b1210PU7A2mt2iz2sUkd08TDqYnDjP5V8k/tF2ngifwnpNt8PvBgh0+TVbm4l8xnUtIAY+QV9E4xkYI55rI8F/t1Wtn8O7TTtc8M3Op+LrOP7M7PMsdrcKq4EzNy24gfMgHUcHnjpPjHL4+1Lw94W1jwtYaRqGk6jZRXduJUcNCJE3FV5IKgkjsRjBz1r5zMMNUi1O2h9LleKpqLgz4SMYClzKuFOOhph2E4Dj8jVm8iUKs6ABZgWC+hHUfSqIB3Y4r66rSUWfKxbYsgOdwfnp0rXs/F/irTbeO1tPFGqQQRjakUd3IqKPYZ4rJC7jg0MoB5GaxcFLRmim09D//2Q==" alt="Perfil" class="w-7 h-7 rounded-full object-cover border border-sky-400/50" />
          <span class="hidden sm:inline text-xs font-semibold text-slate-200">Raí</span>
        </button>
      </div>
    </header>

    <!-- CONTAINER DE PÁGINAS -->
    <main id="page-root" class="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto space-y-5"></main>
  </div>

  <!-- MODAL GENÉRICO (Leitura / Curso / Vídeo / Pesquisa / Criar Projeto) -->
  <div id="app-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-xs p-4">
    <div class="glass-card rounded-3xl max-w-xl w-full p-6 space-y-4 animate-in max-h-[90vh] overflow-y-auto custom-scroll">
      <div class="flex items-start justify-between gap-3 border-b border-sky-500/15 pb-3">
        <div>
          <span id="modal-badge" class="text-[10px] font-bold uppercase tracking-wider text-sky-400"></span>
          <h2 id="modal-title" class="text-lg font-bold text-white mt-0.5"></h2>
        </div>
        <button id="modal-close-btn" class="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white">✕</button>
      </div>
      <div id="modal-body" class="text-xs sm:text-sm text-slate-300 space-y-3 leading-relaxed"></div>
    </div>
  </div>

  <!-- TOAST CONTAINER -->
  <div id="toast-container" class="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 space-y-2 pointer-events-none"></div>

  <!-- ===================================================================== -->
  <!-- SCRIPT MODULAR: ESTRUTURA, DADOS, COMPONENTES, PÁGINAS E CONTROLADOR  -->
  <!-- ===================================================================== -->
  <script>
    (function () {
      'use strict';

      // ===================================================================
      // 1. DATA & STRUCTURES — Núcleo 01 (Isolado, sem dependências externas)
      // ===================================================================
      const NUCLEO_01_DATA = {
        id: 'nucleo-01',
        badge: 'NÚCLEO 01',
        titlePrefix: 'Tecnologia',
        titleMiddle: ', Engenharia',
        titleSuffix: 'Inovação',
        subtitle: 'Explore o universo da tecnologia, da engenharia e das inovações que transformam o mundo.',
        quote: '“Conhecimento é a chave para um futuro melhor.”',
        heroImage: 'data:image/jpeg;base64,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',

        subareas: [
          {
            id: 'engenharia-computacao',
            name: 'Engenharia da Computação',
            icon: 'computer',
            featuredInGrid: true,
            description: 'Arquitetura de computadores, projeto de hardware-software, compiladores e sistemas computacionais de alto desempenho.',
            topics: ['Arquitetura de Processadores', 'Sistemas Digitais', 'Sistemas Operacionais', 'Compiladores']
          },
          {
            id: 'inteligencia-artificial',
            name: 'Inteligência Artificial',
            icon: 'brain',
            featuredInGrid: true,
            description: 'Aprendizado de máquina, redes neurais profundas, processamento de linguagem natural e IA responsável.',
            topics: ['Machine Learning', 'Redes Neurais', 'Visão Computacional', 'Ética em IA']
          },
          {
            id: 'robotica-automacao',
            name: 'Robótica e Automação',
            icon: 'robot',
            featuredInGrid: true,
            description: 'Cinemática, controle de manipuladores, sensores industriais, ROS e automação inteligente.',
            topics: ['Cinemática Robótica', 'Controle PID', 'Sensores e Atuadores', 'Automação Industrial']
          },
          {
            id: 'programacao-desenvolvimento',
            name: 'Programação e Desenvolvimento',
            icon: 'code',
            featuredInGrid: true,
            description: 'Engenharia de software, algoritmos, estruturas de dados, arquitetura web e APIs escaláveis.',
            topics: ['Algoritmos e Estruturas', 'Arquitetura Limpa', 'Desenvolvimento Web', 'Testes Automatizados']
          },
          {
            id: 'eletronica-hardware',
            name: 'Eletrônica e Hardware',
            icon: 'chip',
            featuredInGrid: true,
            description: 'Circuitos analógicos e digitais, microcontroladores, PCBs e instrumentação eletrônica.',
            topics: ['Circuitos Digitais', 'Microcontroladores', 'Projeto de PCB', 'Instrumentação']
          },
          {
            id: 'ciberseguranca',
            name: 'Cibersegurança',
            icon: 'shield',
            featuredInGrid: true,
            description: 'Criptografia aplicada, segurança de redes, testes de invasão éticos e proteção de dados.',
            topics: ['Criptografia', 'Segurança em Aplicações', 'Análise de Vulnerabilidades', 'Zero Trust']
          },
          {
            id: 'redes-infraestrutura',
            name: 'Redes e Infraestrutura de Dados',
            icon: 'network',
            featuredInGrid: true,
            description: 'Protocolos TCP/IP, computação em nuvem, engenharia de redes e alta disponibilidade.',
            topics: ['Protocolos de Rede', 'Cloud Computing', 'Containers & Orquestração', 'Observabilidade']
          },
          {
            id: 'iot',
            name: 'Internet das Coisas (IoT)',
            icon: 'cloud',
            featuredInGrid: true,
            description: 'Dispositivos conectados, telemetria, protocolos MQTT/LoRaWAN e borda inteligente.',
            topics: ['MQTT & CoAP', 'Edge Computing', 'Telemetria em Tempo Real', 'Cidades Inteligentes']
          },
          {
            id: 'sistemas-embarcados',
            name: 'Sistemas Embarcados',
            icon: 'cpu',
            featuredInGrid: false,
            description: 'Firmware em C/C++, RTOS, integração hardware-software e sistemas de tempo real.',
            topics: ['Firmware C/C++', 'FreeRTOS', 'Barramentos I2C/SPI', 'Baixo Consumo']
          },
          {
            id: 'ciencia-de-dados',
            name: 'Ciência de Dados',
            icon: 'chart',
            featuredInGrid: false,
            description: 'Estatística aplicada, pipelines analíticos, modelagem preditiva e visualização de dados.',
            topics: ['Análise Exploratória', 'Modelagem Estatística', 'Engenharia de Dados', 'Visualização']
          }
        ],

        highlights: [
          {
            id: 'hl-ia-engenharia',
            subareaId: 'inteligencia-artificial',
            title: 'O impacto da Inteligência Artificial no futuro da engenharia',
            summary: 'Descubra como a IA está revolucionando a tecnologia e a inovação.',
            date: '15/04/2025',
            views: '24.5k',
            tag: 'Tecnologia',
            image: 'data:image/jpeg;base64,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',
            fullText: 'A integração de modelos de aprendizado de máquina nos fluxos de engenharia permite simular cenários complexos em segundos, detectar falhas estruturais antes da prototipagem física e acelerar descobertas científicas mantendo o engenheiro no centro das decisões.'
          }
        ],

        courses: [
          {
            id: 'crs-python',
            subareaId: 'programacao-desenvolvimento',
            title: 'Fundamentos de Programação em Python',
            meta: 'Curso • 8h • Certificado',
            image: 'data:image/jpeg;base64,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',
            modules: [
              'Módulo 1 — Lógica, variáveis e estruturas de controle',
              'Módulo 2 — Funções, listas, dicionários e arquivos',
              'Módulo 3 — Programação orientada a objetos aplicada',
              'Módulo 4 — Projeto prático de automação em Python'
            ]
          }
        ],

        videos: [
          {
            id: 'vid-robotica',
            subareaId: 'robotica-automacao',
            title: 'Robótica: do conceito à prática',
            meta: '34 min • 452 mil visualizações',
            image: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAoAJIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8ytXTEtuQcZgU/wA6gtuUCjrnin6xIRNb8H/j3X+Zp2lxmaSKNRuZ5AoUdST0r2Iq9RWOSXuwuW4rTdgMzAmrSWSDAdye3Stq98LaxpcmL7Trm3OcfvImX+YqqLco5VxzXuRwTj8SOF1VLZkC6GZk3ozMpOOBmrF34bsLbT47pL6VpidrxFcba6Lw4R5kUGwKXlUbz0Aro/il4Ph0K8hEF4k6zRrKSh4yRXrwyik8NKtFXsc31l+0UWeaaZp1nLcGO9acIVO0xgZz2zmpH0a3ZiqO457itDTrci4xjtV02u1vu5Oa4qeBhKPwmsqrvuYI8PRN96Vx+FTp4XhbBFxIP+A10UFpuxkcnitS20rdyoznpjmu2lldKX2TB4mS0TONHhKEnm5k/KpR4NhY4+1uf+A12raNcqN/2eQJ67eKnsdGnvJlgtrd5JHOFRVJJPbitv7Jw/VIj6zPucMngWCQE/bnAA/uirtp8LluSR9vmDdFAjGSfTrX1F8Ov2Mfjd47t4dU/wCEcXQdMcj/AEvWG+zEr6rEw8xv++Rn1r3rwJ+z/wCB/ge2o3fjT4hafZ3yKjWOqx+UzJhTuWONwWRs4+bGeOK5quFwMbpK7XYuNetJnyZ4E/4J9fFzxxp8OrrbHR7GcBo5tUxAWX+8I/vkY56c9q434jfs7eGfh1rEfh29+L/h281NpFhe1t/MZoy3HJCkY/EV678Sv2xfiX4Z/t/4bSeMo7yz1HLWGsJuM8kY3Ax73AYBztBJAwM81V/Z0vfB/hn4LeN/j5f2VrqPjia/XSNDe6USHTsqC9wobPz8sQx5+UY615M/YKXJGKudaVR6t6HiGt/s8+JPDwebVrPUoLZCB9oNm4hbPQhyMYI6c1gn4dWqts+3Pkf7Ar0Twh8bPGtj4uh1nULl73TtWmaC586589b1M/PHOhJ+8MkZ5BA6V3Pjzwv4IudUbXfh/JfpptxKUnsr6Hy5rKbGdmckOhByrA9iDgiuqhRw1X3XEzlzxV0zwP8A4VpAeftsn/fsUV7Evh9ioOzt6UV0f2dQ7C9pM+YNcCiS2IP/AC7J/M1FpvmRzRNEzKwkBBHUHNLrZJlt8/8APsg/U1Z8MfZzqtkl6xFu1ynmkDJCbhn9K+Wpq9ZHpTfuO56fbeOfF13AmmXN888IPCyjePzNZ92FvJjJPaxKwJB8tdua9+1nSv2fNKtkn0q/vL25YEhAuMH3rxe7sllvriS1UiJpCUBPIHavvXQcaSu7ni80VITQLrStOmhe4iYsJVJDDKkZ7103xMv7HxLexzaX5MaiNRiM8dKwIdIeTGU/GtCPw4FsLu5mmZHiUGNAOpr0KTqOi6PLozCaXOp3OUsLR1uMEdOK00sxuO4cZ5q7pVizzAOO9bltp0ElysLAAu4UHGevFY08PaPNsKVS8rI9E/Z1/Zn8RfHrXJLeylGm6Hp21tS1OUZWIHoiDjfIccLwAMkmvpmX9mmbwhe20HgXw/ommaZagpPrGrRw6lfXLDq6RklE6ccDBwfavUtBsPC3wa+D2k+B/DPiSzs9SeKKaaUtGJZZnIaVijEZyMqCR0wccYPjnxg+NWtWMMvhvRZVh1Ca1e982RG8qO3RgHYsBt3c8AkZ/KvFlXlWm5KVo9joULJK2pf+Ovxy8BfDbwYmjeIbFn3J5AksLWMTBihG5iFwCT68e3FeK/AD4v8AjD4aaM+uP8PvD0ckgkuLF76GFL+eE8xgvkuGb+8Qo6Yz0HzZ8WvjI/jSaTwdFeqthcXkf2vVZlLOdrZO1eyAnPJ3H0GateCPGY8TySaObiR7iBQq3JUDzOOuOzcH64zXFDFwqVfZX0/M6nh3GHNY+o/GX7Z3xE8VR77bU/7LtpkyIbUEuoPZnbof1614vrHi7W/Ed15gknupZCdzO7SPn1JJr0n4P/s0SeMNDuvE/iDxDbaTo1ncys89yQrlNxYbVOB345xXR6zr37PnwssLi08JWp8X6u8DRwy8rbwSEEbmfo2OoVQ3u1d1KFSb5IRMZKMVds+NvjN4T1myfStd1Fhawzzi3R5QcKfvbjgEkD2BNdT+z94U8VeIPCPiDTLBTcRI/wBpW2OQbuIffeIHG4qQD6/NXa3M3w1+IWm/2J8T7rxLBcQTNNaajA0dyFBXBiaM7cLkAggZHTkVztl8I/iV8Rml0X4bauxsNBUSxxR3QtmihOUErHhm687R3rza+ArUMQ67V/I7IV4SpqFzz02Fl4e1sSXF2CsUzNDaFvnMx4+7jP517x4Wstf8WaQJ9PvLjUoLKQG5WfaZ4lYcFSOWjVsjHbjjBrC1T9ly98EaFaeIlu11i+jy97coS4LZ+YDPPB4z168U/wAAeNpfAXiG3vdNjKmZ/wB6mMrJ6gj0xVUvawfM9Bt01oe82XwqklsreUwNl4kY8eoFFdnYfGfwo9jbuLiOPdEh2Ej5eBx+FFH1qr3OrlgfldrDZkgz2t0/rUuiKr3UCt3lA/UUUV4VHWsgn8LR754f8GXGsuzG8trO3jdVkubqQRxqx+6pPqecDrxXu/wq/Z08DfEvUrTw54Z+JbXOq3FvLJJL/Z5NpHMhx5ZYuHyeCDtI60UV9g8VUp8yj0R5cqUWjqPFX7FnxM8HWTai2mW+oW8e4u1nJ5hUA9SvDe/SvFfFeiTaKRbGA5cfOpHIxRRXu5NjauMw83UtdHn4qmqbSRzek6cJLpTtA59K6O00lrXUobyOM7oZUlXjurA/0oor0qcIyhZnHOTi7o5j4keDtZ1C31Pxv4t8aXcGs6hdytplu0MsztF5gYykrkheq7iMZB9a80/4Wj8TNR8Nal4P1DxHLJYxhDumjzIU3hSiuRuCncDj2oor4DOKMaFS9PTU9rBVpTbhLbQ9C1f4X2vij4RweKfDFuFs7VriJljceXbJAuCXGMmZyGlZ2PCtGq96zP2fPhvK3iqx8U+NrkWmjWkTTSrE4ae5AUbI0weHOcZb7uMnpyUVpgMLSxOIhzroYU8TUhTqJPqes+INS1LWHkWW4n+xhj5Nu0pZIkzwAPYVytxp7knaMUUV966UIxskeUpOVm2YVxaSJI1dJ8NPF2seAfFtj4m0mYq9u+2aLPyzwn78bDuCMjn2PaiivOq04yumdMZOOqPuvwV4Z8P+JLOTxR4MbTn8Fa9bvJfadJxNY3xxnaeeDk7gcdjXxz+0f4IsPhx4guL/AEq6gfTLkNIjRureS/8Ad4796KK+PxH7qUox2R7NP34Js8Oi+ImpiNAdIvSdo5LRjP4Y4ooory/rEja7P//Z',
            summary: 'Aula demonstrativa sobre cinemática direta e inversa em braços robóticos articulados, calibração de juntas e controle de precisão em laboratório.'
          }
        ],

        researches: [
          {
            id: 'res-quantica',
            subareaId: 'engenharia-computacao',
            title: 'Avanços em computação quântica',
            date: '12/04/2025',
            image: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAiACYDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDQ/wCEn8J380Wo/wDCYeHZ45obdomOu28ahRAi4KGJ2zkN3GRxXxN+2Dquh6x+0J4i1HRtRtr+08rT41mtZBJGWSzhVtrAYOCrD8DXiQLDhmyO+KQsCfrX2GYZvPH0o0prSKseRQw3sJuae59teF/+ChOl6P8AFHxDqF/4V+xeDtUPm2bafpNs+oRXIWIfaJlaRVmdhEUP7wYVh15B0NO/bq+FWqaXp+i63pnjGxvpbeS0bW9OtrO0k0lGuUkCQRJKI5FcKVeTbG4ViMPyT8IsoycUbSvpXhOkm9Du5z73+K/7Y/wGk8ba7eaZo2v6nffbGsftFlFanTprWG4upI5YWZw5LC5HVQPlNFfBKruOQaKXsRe0LyQRsQCmQe+7BrpND8LaPe2ktxeGUsp2osbchvfNXLPw1o1wEjtLuQTMjz7IleQqgY/eBAxx7n1qzpUdzp6yISHTflSuRu49Dz1Fe/hsLBu0kmeZWrytdEtt8P8ARLlQVt5l9cyn/Cu60D9lzU/EfkzWllcWls4AMt3LsyT3C4yR79K6DS9b8M+GfEy3vhjU7G7Wyl3WwvYgVfgjJVsBup49a9v0X9pDT21bTNa1DwYPtOkybkaGYSW7HbgkxMNvU5yMYPfivbjgMOldxPGq4+uvguec6F+xNpN1EwOl+I9bkjwJJbIFY1J7AkYP4GivpLXf2utJ1nTIpLnxZHpDLKNyywXEGDhuPkzn6e1FOOGp2+BHOsbjJK7uflL4jkkTXbkK7D5UHB+lfTv7PtlZ6npPhxNStIbtXjudwnjEgba+BnOc4HSiivDyf/ep+p7+a/7rAtfHPStLs5bkWem2sAXIHlwquBjpwK+cNevb2C5gWC7mjAtosBJCPX0oor2Md8B5uW9ShNqOoS5jlvrh0yG2tKxGcdcZooorzI7HpI//2Q==',
            abstract: 'Revisão técnica sobre correção de erros em qubits supercondutores, portas lógicas quânticas e perspectivas para criptografia pós-quântica.'
          },
          {
            id: 'res-redes-neurais',
            subareaId: 'inteligencia-artificial',
            title: 'Redes neurais: aplicações e desafios',
            date: '05/04/2025',
            image: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAiACYDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDwbwRbfDXx34A0uz8eWGo3txoFzOsNvaSiEhXVC29+eMqOB75xWqnxD+A3g3T7rULzwHY3KWtykdlE0ZvJkUr8vzsdpwVY4JHUV6BH8b/2ePgZM3hq70a2vbuUs0g03T3kds/3g6jryBg81t+FvHvwv+Nuu6boFl+z3qNxoV1mKaW58PxQpCzYw/mbh8vc459M9K994yrj5eyaaTMXh6eCg6kGpP7z42+IHxC8TePvE7a/Yadc6HDJBEsK2biASBVwJGVMqGOM7V4XpnjNYmpeFtb8SPE+q+KbkTLGqFtQSYg4JxzhhwCB2r9CPEH7JXwyguL1YdBi8MaVHgx3x1kSx4Azk28iYHf5d4x61y+pfCr4CeH0je28d3OsSA8Q6ZaBzn3bfsA/GvosNhIcns29D5vE42alzpanwfp/wz1GLzfMukZHbiWBkmBxx0VsjOe/pRXu3xyj0gTWdh4Z8G6j5MbF2uYJY1klJGMOAO2PU9aKiVGNF8kdhRrVay55aHz9a/FT4lQPBMviW8aS1XZDJKiyOi9gGYE4rpbf9pr9oSxTbZ/EzXIV9EKj+S15tHp97IwG4BiPu5OavS+FdZjYpJtRgiybWbB2sAVPvkEEexrw40q0l7qZ7bnSjpJnQa78a/jN4nuRd+IfHmt6hKAFH2mYyAAegPA/Kmx/GP4rwx+VH4r1FEUYAVFAH6VUsPhn4rv4Gu7aGNoIwDJLv+VMjIyex9qv2PwX8Z6nbz3NrPp4EEYlZXugrMucEqD1xnmumGFx1vcizldbCK/M0Z1x8TfiRdP5lx4l1Bz6nH+FFVr3wD4j0+PzrnYkW/yt5JI3YzjIHpRWUqWKTtJO5qpYdq6aNfW4oo5VEcSLuhRjhQMnZ1rovAcUUuq3KyxI6iNwAyggDyzRRXv4P4keXi/hZ2WjgJpV0qAKDE4wOB1rVCqlrMUAUrakDHGMuM0UV9VT3Pm6/wARyXjABpoomGUwH2npux1x60UUV5lf+Izup/Cj/9k=',
            abstract: 'Análise de arquiteturas eficientes em energia, interpretabilidade de pesos sinápticos e redução de alucinações em modelos fundacionais.'
          }
        ],

        projects: [
          {
            id: 'prj-drone',
            subareaId: 'robotica-automacao',
            title: 'Drone Autônomo de Inspeção',
            author: 'Equipe LabTech',
            summary: 'Mapeamento aéreo com visão computacional embarcada para inspeção de painéis solares.',
            stack: 'Python, ROS2, OpenCV'
          },
          {
            id: 'prj-iot-agri',
            subareaId: 'iot',
            title: 'Estação IoT de Monitoramento Ambiental',
            author: 'Raí Silva',
            summary: 'Nó sensor ESP32 com telemetria MQTT para umidade, temperatura e consumo energético.',
            stack: 'C++, ESP32, MQTT'
          },
          {
            id: 'prj-sec-scanner',
            subareaId: 'ciberseguranca',
            title: 'Auditor de Cabeçalhos HTTP',
            author: 'Clara Mendes',
            summary: 'Ferramenta educativa para diagnosticar configurações TLS e políticas de segurança web.',
            stack: 'TypeScript, Node'
          }
        ],

        notifications: [
          { id: 'n1', text: 'Nova aula publicada em Robótica e Automação.', time: 'Agora' },
          { id: 'n2', text: 'Artigo sobre Computação Quântica atingiu 12 mil leituras.', time: '2h atrás' },
          { id: 'n3', text: 'Assistente de IA do Núcleo 01 pronto para dúvidas.', time: 'Hoje' }
        ]
      };

      // ===================================================================
      // 2. STATE MANAGER (Memória isolada do Núcleo 01)
      // ===================================================================
      const state = {
        activeNav: 'inicio',
        currentPage: 'home', // 'home' | 'subarea'
        activeSubareaId: null,
        searchQuery: '',
        showAllSubareas: false,
        assistantOpen: true,
        assistantMessages: [
          {
            role: 'assistant',
            text: 'Olá! Sou o assistente da Elolumi. Como posso te ajudar hoje neste núcleo?'
          }
        ],
        projects: [...NUCLEO_01_DATA.projects],
        notificationsRead: false
      };

      // ===================================================================
      // 3. ICON HELPER (SVG reutilizável)
      // ===================================================================
      function getIconSvg(name, cls = 'w-5 h-5') {
        const icons = {
          home: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>`,
          grid: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>`,
          star: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>`,
          users: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`,
          user: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`,
          settings: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`,
          computer: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>`,
          brain: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>`,
          robot: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"/></svg>`,
          code: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg>`,
          chip: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>`,
          shield: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`,
          network: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"/></svg>`,
          cloud: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"/></svg>`,
          cpu: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
          chart: `<svg class="${cls}" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>`
        };
        return icons[name] || icons.chip;
      }

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function showToast(msg) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = 'px-4 py-2.5 rounded-xl bg-slate-900/95 border border-sky-400/40 text-sky-100 text-xs font-semibold shadow-xl animate-in';
        el.textContent = msg;
        container.appendChild(el);
        setTimeout(() => {
          el.style.opacity = '0';
          el.style.transition = 'opacity 0.25s ease';
          setTimeout(() => el.remove(), 260);
        }, 2800);
      }

      // ===================================================================
      // 4. COMPONENTE: SIDEBAR & HEADER
      // ===================================================================
      function renderSidebar() {
        const navItems = [
          { id: 'inicio', label: 'Início', icon: 'home', arrow: false },
          { id: 'nucleos', label: 'Núcleos', icon: 'grid', arrow: true },
          { id: 'experiencias', label: 'Experiências', icon: 'star', arrow: false },
          { id: 'comunidade', label: 'Comunidade', icon: 'users', arrow: false },
          { id: 'perfil', label: 'Perfil', icon: 'user', arrow: false },
          { id: 'configuracoes', label: 'Configurações', icon: 'settings', arrow: false }
        ];

        const navEl = document.getElementById('sidebar-nav');
        navEl.innerHTML = navItems.map(item => {
          const isActive = state.activeNav === item.id;
          return `
            <button
              data-nav-id="${item.id}"
              class="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 transition ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500/20 to-blue-600/10 border border-sky-400/35 text-white font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
              }"
            >
              <span class="flex items-center gap-3">
                <span class="${isActive ? 'text-sky-400' : 'text-slate-400'}">${getIconSvg(item.icon, 'w-4 h-4')}</span>
                <span>${item.label}</span>
              </span>
              ${item.arrow ? `<span class="text-slate-400 text-xs">›</span>` : ''}
            </button>
          `;
        }).join('');

        navEl.querySelectorAll('button[data-nav-id]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-nav-id');
            state.activeNav = id;
            if (id === 'inicio' || id === 'nucleos') {
              state.currentPage = 'home';
              state.activeSubareaId = null;
              renderApp();
            } else {
              renderSidebar();
              showToast(`Módulo "${btn.innerText.trim()}" será conectado na fase de integração.`);
            }
            toggleMobileSidebar(false);
          });
        });
      }

      function renderNotifications() {
        const list = document.getElementById('notif-list');
        const badge = document.getElementById('notif-badge');
        if (state.notificationsRead) {
          badge.classList.add('hidden');
          list.innerHTML = `<p class="text-slate-400 text-center py-2">Sem novas notificações no Núcleo 01.</p>`;
        } else {
          badge.classList.remove('hidden');
          badge.textContent = String(NUCLEO_01_DATA.notifications.length);
          list.innerHTML = NUCLEO_01_DATA.notifications.map(n => `
            <div class="p-2 rounded-xl bg-slate-900/80 border border-sky-500/15">
              <div class="text-slate-200">${escapeHtml(n.text)}</div>
              <div class="text-[10px] text-sky-400 mt-0.5">${escapeHtml(n.time)}</div>
            </div>
          `).join('');
        }
      }

      function toggleMobileSidebar(open) {
        const sb = document.getElementById('app-sidebar');
        const bd = document.getElementById('mobile-backdrop');
        if (open) {
          sb.classList.remove('-translate-x-full');
          bd.classList.remove('hidden');
        } else {
          sb.classList.add('-translate-x-full');
          bd.classList.add('hidden');
        }
      }

      // ===================================================================
      // 5. COMPONENTES DA HOME DO NÚCLEO 01
      // ===================================================================
      function renderHeroBanner() {
        return `
          <section class="relative rounded-3xl overflow-hidden border border-sky-400/25 min-h-[240px] sm:min-h-[270px] flex items-center shadow-2xl">
            <div class="absolute inset-0 bg-[#040b1c]"></div>
            <img src="${NUCLEO_01_DATA.heroImage}" alt="Tecnologia, Engenharia e Inovação" style="-webkit-mask-image: linear-gradient(to right, transparent 0%, black 22%); mask-image: linear-gradient(to right, transparent 0%, black 22%);" class="absolute right-0 top-0 h-full w-full md:w-[68%] object-contain object-right opacity-95" />
            <div class="absolute inset-0 bg-gradient-to-r from-[#040b1c] via-[#040b1c]/85 via-35% to-transparent"></div>

            <div class="relative z-10 p-6 sm:p-8 lg:p-10 max-w-2xl space-y-4">
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 text-[11px] font-bold tracking-wider">
                ${getIconSvg('chip', 'w-3.5 h-3.5')}
                <span>${NUCLEO_01_DATA.badge}</span>
              </div>

              <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                <span class="text-sky-300">${NUCLEO_01_DATA.titlePrefix}</span>${NUCLEO_01_DATA.titleMiddle}<br class="hidden sm:inline" />
                e <span class="text-sky-300">${NUCLEO_01_DATA.titleSuffix}</span>
              </h1>

              <p class="text-xs sm:text-sm text-slate-300 max-w-lg leading-relaxed">
                ${NUCLEO_01_DATA.subtitle}
              </p>

              <button id="hero-explore-btn" class="hero-glow-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white transition">
                ${getIconSvg('chip', 'w-4 h-4')}
                <span>Explorar este núcleo →</span>
              </button>
            </div>

            
          </section>
        `;
      }

      function renderSubareasSection(filteredSubareas) {
        const visibleList = state.showAllSubareas || state.searchQuery
          ? filteredSubareas
          : filteredSubareas.filter(s => s.featuredInGrid);

        return `
          <section id="subareas-section" class="space-y-3">
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              ${visibleList.map(sub => `
                <button
                  data-subarea-id="${sub.id}"
                  class="subarea-card rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 text-left"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-sky-500/12 border border-sky-400/25 text-sky-400 flex items-center justify-center shrink-0">
                      ${getIconSvg(sub.icon, 'w-5 h-5')}
                    </div>
                    <span class="text-xs font-semibold text-slate-100 leading-snug">${escapeHtml(sub.name)}</span>
                  </div>
                  <span class="text-sky-400/80 text-sm shrink-0">›</span>
                </button>
              `).join('')}
            </div>
            ${!state.searchQuery ? `
              <div class="flex justify-end">
                <button id="toggle-all-subareas-btn" class="text-[11px] font-semibold text-sky-400 hover:text-sky-300 transition">
                  ${state.showAllSubareas ? 'Mostrar apenas 8 principais ↑' : 'Ver todas as 10 subáreas (inclui Sistemas Embarcados e Ciência de Dados) ↓'}
                </button>
              </div>
            ` : ''}
          </section>
        `;
      }

      function renderContentColumn(query) {
        const match = (text) => !query || text.toLowerCase().includes(query);

        const hl = NUCLEO_01_DATA.highlights.filter(i => match(i.title + ' ' + i.summary))[0] || NUCLEO_01_DATA.highlights[0];
        const crs = NUCLEO_01_DATA.courses.filter(i => match(i.title))[0] || NUCLEO_01_DATA.courses[0];
        const vid = NUCLEO_01_DATA.videos.filter(i => match(i.title))[0] || NUCLEO_01_DATA.videos[0];
        const resList = NUCLEO_01_DATA.researches.filter(i => match(i.title));
        const projectsList = state.projects.filter(i => match(i.title + ' ' + i.summary + ' ' + i.stack));

        return `
          <div class="space-y-5">
            <!-- Grid de 4 Cards (Destaques, Cursos, Vídeos, Pesquisas) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

              <!-- Destaques do Núcleo -->
              <div class="glass-card rounded-2xl p-3.5 flex flex-col justify-between space-y-3 transition">
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                      <span class="text-amber-400">★</span> Destaques do Núcleo
                    </span>
                    <button data-open-highlight="${hl.id}" class="text-[10px] text-sky-400 hover:underline whitespace-nowrap shrink-0">Ver mais →</button>
                  </div>
                  <img src="${hl.image}" alt="${escapeHtml(hl.title)}" class="w-full h-28 object-cover rounded-xl border border-sky-400/20" />
                  <h3 class="text-xs sm:text-sm font-bold text-white leading-snug">${escapeHtml(hl.title)}</h3>
                  <p class="text-[11px] text-slate-400 leading-relaxed line-clamp-2">${escapeHtml(hl.summary)}</p>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-sky-500/15 text-[10px] text-slate-400">
                  <span>📅 ${hl.date} · 👁 ${hl.views}</span>
                  <button data-open-highlight="${hl.id}" class="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 font-semibold">${hl.tag}</button>
                </div>
              </div>

              <!-- Cursos e Aprendizagem -->
              <div class="glass-card rounded-2xl p-3.5 flex flex-col justify-between space-y-3 transition">
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                      <span class="text-sky-400">🎓</span> Cursos e Aprendizagem
                    </span>
                    <button data-open-course="${crs.id}" class="text-[10px] text-sky-400 hover:underline whitespace-nowrap shrink-0">Ver mais →</button>
                  </div>
                  <div class="relative">
                    <img src="${crs.image}" alt="${escapeHtml(crs.title)}" class="w-full h-28 object-cover rounded-xl border border-sky-400/20" />
                    <div class="absolute inset-0 flex items-center justify-center">
                      <span class="w-9 h-9 rounded-full bg-slate-900/80 border border-sky-400/60 flex items-center justify-center text-white text-xs">▶</span>
                    </div>
                  </div>
                  <h3 class="text-xs sm:text-sm font-bold text-white leading-snug">${escapeHtml(crs.title)}</h3>
                  <p class="text-[11px] text-slate-400">${escapeHtml(crs.meta)}</p>
                </div>
                <button data-open-course="${crs.id}" class="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-semibold text-sky-200 transition">
                  Iniciar curso →
                </button>
              </div>

              <!-- Vídeos e Aulas -->
              <div class="glass-card rounded-2xl p-3.5 flex flex-col justify-between space-y-3 transition">
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                      <span class="text-blue-400">▶</span> Vídeos e Aulas
                    </span>
                    <button data-open-video="${vid.id}" class="text-[10px] text-sky-400 hover:underline whitespace-nowrap shrink-0">Ver mais →</button>
                  </div>
                  <img src="${vid.image}" alt="${escapeHtml(vid.title)}" class="w-full h-28 object-cover rounded-xl border border-sky-400/20" />
                  <h3 class="text-xs sm:text-sm font-bold text-white leading-snug">${escapeHtml(vid.title)}</h3>
                  <p class="text-[11px] text-slate-400">${escapeHtml(vid.meta)}</p>
                </div>
                <button data-open-video="${vid.id}" class="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-semibold text-sky-200 transition">
                  Assistir agora →
                </button>
              </div>

              <!-- Pesquisas e Publicações -->
              <div class="glass-card rounded-2xl p-3.5 flex flex-col justify-between space-y-3 transition">
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                      <span class="text-sky-300">📄</span> Pesquisas e Publicações
                    </span>
                    <button data-open-research="${NUCLEO_01_DATA.researches[0].id}" class="text-[10px] text-sky-400 hover:underline whitespace-nowrap shrink-0">Ver mais →</button>
                  </div>
                  <div class="space-y-2.5">
                    ${(resList.length ? resList : NUCLEO_01_DATA.researches).map(r => `
                      <button data-open-research="${r.id}" class="w-full p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 border border-sky-500/20 flex items-center gap-2.5 text-left transition">
                        <img src="${r.image}" alt="${escapeHtml(r.title)}" class="w-14 h-14 rounded-lg object-cover shrink-0 border border-sky-400/20" />
                        <div class="min-w-0">
                          <div class="text-xs font-bold text-white leading-snug line-clamp-2">${escapeHtml(r.title)}</div>
                          <div class="text-[10px] text-slate-400 mt-1">📅 ${r.date}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                </div>
                <button data-open-research="${NUCLEO_01_DATA.researches[0].id}" class="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-semibold text-sky-200 transition">
                  Explorar artigos →
                </button>
              </div>
            </div>

            <!-- Linha Inferior: Projetos e Inovação + Banner Criar Projeto -->
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              <div class="xl:col-span-7 glass-card rounded-2xl p-4 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                    <span class="text-amber-300">💡</span> Projetos e Inovação (${projectsList.length})
                  </span>
                  <button id="open-create-project-link" class="text-[11px] text-sky-400 hover:underline">+ Adicionar</button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  ${projectsList.slice(0, 3).map(p => `
                    <button data-open-project="${p.id}" class="p-3 rounded-xl bg-slate-900/85 hover:bg-slate-800/90 border border-sky-400/20 text-left space-y-1.5 transition">
                      <div class="text-xs font-bold text-white line-clamp-1">${escapeHtml(p.title)}</div>
                      <p class="text-[11px] text-slate-400 line-clamp-2">${escapeHtml(p.summary)}</p>
                      <div class="text-[10px] font-semibold text-sky-400 truncate">${escapeHtml(p.stack)}</div>
                    </button>
                  `).join('') || `<p class="text-xs text-slate-400 col-span-3">Nenhum projeto encontrado para este filtro.</p>`}
                </div>
              </div>

              <div class="xl:col-span-5 glass-card rounded-2xl p-5 flex flex-col sm:flex-row xl:flex-col justify-between gap-4 bg-gradient-to-r from-[#0b1b3a] to-[#08132b]">
                <div class="flex items-start gap-3">
                  <div class="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0 text-lg">
                    🚀
                  </div>
                  <div class="space-y-1">
                    <h3 class="text-sm sm:text-base font-bold text-white">Transforme conhecimento em soluções.</h3>
                    <p class="text-xs text-slate-300">Desenvolva projetos, compartilhe ideias e faça parte da inovação.</p>
                  </div>
                </div>
                <div class="flex justify-end">
                  <button id="create-project-cta-btn" class="hero-glow-btn px-5 py-2.5 rounded-full text-xs font-semibold text-white transition">
                    Criar Projeto →
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // ===================================================================
      // 6. COMPONENTE: ASSISTENTE DE IA (Local / Isolado no Núcleo 01)
      // ===================================================================
      function renderAssistantColumn() {
        if (!state.assistantOpen) {
          return `
            <div class="flex lg:justify-end">
              <button id="reopen-assistant-btn" class="glass-card px-4 py-3 rounded-2xl text-xs font-semibold text-sky-300 flex items-center gap-2">
                <span>🤖</span> Abrir Assistente de IA
              </button>
            </div>
          `;
        }

        const quickPrompts = [
          'Explique IA de forma simples',
          'Sugira cursos de tecnologia',
          'Me ajude com um projeto'
        ];

        return `
          <aside class="glass-card rounded-2xl p-4 flex flex-col justify-between h-full min-h-[420px] space-y-3">
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-sky-500/15 pb-3">
                <div class="flex items-center gap-2.5">
                  <div class="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-lg">🤖</div>
                  <div>
                    <div class="text-xs font-bold text-white">Assistente de IA</div>
                    <div class="text-[10px] text-emerald-400 flex items-center gap-1">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span> Online
                    </div>
                  </div>
                </div>
                <button id="close-assistant-btn" class="p-1 rounded-lg text-slate-400 hover:text-white" aria-label="Minimizar assistente">✕</button>
              </div>

              <div id="assistant-messages" class="space-y-2 max-h-56 overflow-y-auto custom-scroll pr-1">
                ${state.assistantMessages.map(m => `
                  <div class="p-2.5 rounded-xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-600/30 border border-blue-400/30 text-white ml-4'
                      : 'bg-slate-900/90 border border-sky-500/20 text-slate-200'
                  }">
                    ${escapeHtml(m.text)}
                  </div>
                `).join('')}
              </div>

              <div class="space-y-1.5">
                ${quickPrompts.map(q => `
                  <button
                    data-quick-prompt="${escapeHtml(q)}"
                    class="w-full px-3 py-2 rounded-xl bg-[#0b1936] hover:bg-[#11244c] border border-sky-400/20 text-left text-[11px] text-sky-200 transition"
                  >
                    ${escapeHtml(q)}
                  </button>
                `).join('')}
              </div>
            </div>

            <form id="assistant-form" class="flex items-center gap-2 pt-2 border-t border-sky-500/15">
              <input
                id="assistant-input"
                type="text"
                placeholder="Digite sua pergunta..."
                class="flex-1 px-3 py-2 rounded-xl bg-slate-900/90 border border-sky-400/25 focus:border-sky-400 text-xs text-white placeholder-slate-400 outline-none"
              />
              <button type="submit" class="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shrink-0 transition" aria-label="Enviar">
                ➤
              </button>
            </form>
          </aside>
        `;
      }

      function generateLocalAssistantReply(question) {
        const q = question.toLowerCase();
        if (q.includes('simples') || q.includes('o que é ia') || q.includes('ia')) {
          return 'Inteligência Artificial é o campo da computação que cria sistemas capazes de reconhecer padrões, aprender com dados e apoiar decisões humanas — sem substituir seu pensamento crítico.';
        }
        if (q.includes('curso') || q.includes('aprender')) {
          return 'Neste núcleo você pode começar por "Fundamentos de Programação em Python" (8h) ou explorar a subárea de Engenharia da Computação e Sistemas Embarcados.';
        }
        if (q.includes('projeto')) {
          return 'Ótima ideia! Clique em "Criar Projeto →" abaixo para registrar título, stack (ex.: ESP32, Python, ROS2) e objetivo. Posso sugerir começar por um protótipo de sensor IoT ou visão computacional.';
        }
        return 'Entendi! Como estamos no módulo isolado do Núcleo 01 (Tecnologia, Engenharia e Inovação), posso te orientar sobre as 10 subáreas, cursos e projetos deste núcleo.';
      }

      // ===================================================================
      // 7. PÁGINAS (NucleoHome & SubcategoriaPage)
      // ===================================================================
      function renderNucleoHome() {
        const query = state.searchQuery.trim().toLowerCase();
        const filteredSubareas = NUCLEO_01_DATA.subareas.filter(s =>
          !query ||
          s.name.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query)
        );

        return `
          <div class="space-y-5 animate-in">
            ${renderHeroBanner()}
            ${renderSubareasSection(filteredSubareas)}
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div class="lg:col-span-9">
                ${renderContentColumn(query)}
              </div>
              <div class="lg:col-span-3">
                ${renderAssistantColumn()}
              </div>
            </div>
          </div>
        `;
      }

      function renderSubcategoriaPage(subareaId) {
        const sub = NUCLEO_01_DATA.subareas.find(s => s.id === subareaId) || NUCLEO_01_DATA.subareas[0];
        const relatedProjects = state.projects.filter(p => p.subareaId === sub.id);

        return `
          <div class="space-y-6 animate-in">
            <button id="back-to-nucleo-btn" class="inline-flex items-center gap-2 text-xs font-semibold text-sky-400 hover:text-sky-300">
              ← Voltar para Tecnologia, Engenharia e Inovação
            </button>

            <div class="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
              <div class="flex items-center gap-3">
                <div class="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-300 flex items-center justify-center">
                  ${getIconSvg(sub.icon, 'w-6 h-6')}
                </div>
                <div>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-sky-400">Núcleo 01 · Subárea</span>
                  <h1 class="text-2xl sm:text-3xl font-extrabold text-white">${escapeHtml(sub.name)}</h1>
                </div>
              </div>
              <p class="text-sm text-slate-300 max-w-3xl leading-relaxed">${escapeHtml(sub.description)}</p>
              <div class="flex flex-wrap gap-2 pt-1">
                ${sub.topics.map(t => `
                  <span class="px-3 py-1 rounded-full bg-sky-500/12 border border-sky-400/25 text-xs font-medium text-sky-200">
                    ${escapeHtml(t)}
                  </span>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="glass-card rounded-2xl p-5 space-y-3">
                <h2 class="text-sm font-bold text-white">Trilha Inicial Recomendada</h2>
                <p class="text-xs text-slate-300 leading-relaxed">
                  Explore os fundamentos práticos de <strong>${escapeHtml(sub.name)}</strong> com foco em resolução de problemas reais e autonomia técnica.
                </p>
                <button id="subarea-create-project-btn" class="hero-glow-btn px-4 py-2 rounded-xl text-xs font-semibold text-white">
                  + Iniciar Projeto nesta Subárea
                </button>
              </div>

              <div class="glass-card rounded-2xl p-5 space-y-3">
                <h2 class="text-sm font-bold text-white">Projetos desta Subárea (${relatedProjects.length})</h2>
                ${relatedProjects.length
                  ? relatedProjects.map(p => `
                      <div class="p-3 rounded-xl bg-slate-900/80 border border-sky-400/20">
                        <div class="text-xs font-bold text-white">${escapeHtml(p.title)}</div>
                        <div class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(p.summary)}</div>
                        <div class="text-[10px] text-sky-400 mt-1">${escapeHtml(p.stack)}</div>
                      </div>
                    `).join('')
                  : `<p class="text-xs text-slate-400">Ainda não há projetos cadastrados nesta subárea. Seja o primeiro a criar!</p>`
                }
              </div>
            </div>
          </div>
        `;
      }

      // ===================================================================
      // 8. MODAIS (Artigos, Cursos, Vídeos, Pesquisas e Novo Projeto)
      // ===================================================================
      function openModal(badge, title, bodyHtml) {
        document.getElementById('modal-badge').textContent = badge;
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        const modal = document.getElementById('app-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }

      function closeModal() {
        const modal = document.getElementById('app-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }

      function openCreateProjectModal(defaultSubareaId = 'engenharia-computacao') {
        const options = NUCLEO_01_DATA.subareas.map(s =>
          `<option value="${s.id}" ${s.id === defaultSubareaId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
        ).join('');

        openModal(
          'Núcleo 01 · Projetos e Inovação',
          'Criar Novo Projeto Tecnológico',
          `
            <form id="create-project-form" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-slate-200 mb-1">Título do Projeto *</label>
                <input id="prj-title-input" type="text" required placeholder="Ex: Monitoramento IoT com ESP32" class="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-sky-400/25 text-xs text-white outline-none" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-200 mb-1">Subárea</label>
                <select id="prj-subarea-input" class="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-sky-400/25 text-xs text-white outline-none">
                  ${options}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-200 mb-1">Tecnologias Aplicadas *</label>
                <input id="prj-stack-input" type="text" required placeholder="Ex: Python, Arduino, C++" class="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-sky-400/25 text-xs text-white outline-none" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-200 mb-1">Resumo Técnico *</label>
                <textarea id="prj-summary-input" rows="3" required placeholder="Descreva o problema e a solução proposta..." class="w-full p-3 rounded-xl bg-slate-900 border border-sky-400/25 text-xs text-white outline-none"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" id="cancel-project-btn" class="px-4 py-2 rounded-xl border border-slate-600 text-xs font-semibold text-slate-300">Cancelar</button>
                <button type="submit" class="hero-glow-btn px-5 py-2 rounded-xl text-xs font-semibold text-white">Salvar Projeto</button>
              </div>
            </form>
          `
        );

        document.getElementById('cancel-project-btn').addEventListener('click', closeModal);
        document.getElementById('create-project-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const newProject = {
            id: 'prj-' + Date.now(),
            subareaId: document.getElementById('prj-subarea-input').value,
            title: document.getElementById('prj-title-input').value.trim(),
            author: 'Raí Silva',
            summary: document.getElementById('prj-summary-input').value.trim(),
            stack: document.getElementById('prj-stack-input').value.trim()
          };
          state.projects.unshift(newProject);
          closeModal();
          renderApp();
          showToast('Projeto adicionado ao Núcleo 01!');
        });
      }

      // ===================================================================
      // 9. RENDER & EVENT BINDING
      // ===================================================================
      function bindPageEvents() {
        document.getElementById('hero-explore-btn')?.addEventListener('click', () => {
          document.getElementById('subareas-section')?.scrollIntoView({ behavior: 'smooth' });
        });

        document.getElementById('toggle-all-subareas-btn')?.addEventListener('click', () => {
          state.showAllSubareas = !state.showAllSubareas;
          renderApp();
        });

        document.querySelectorAll('button[data-subarea-id]').forEach(btn => {
          btn.addEventListener('click', () => {
            state.currentPage = 'subarea';
            state.activeSubareaId = btn.getAttribute('data-subarea-id');
            renderApp();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        });

        document.getElementById('back-to-nucleo-btn')?.addEventListener('click', () => {
          state.currentPage = 'home';
          state.activeSubareaId = null;
          renderApp();
        });

        document.getElementById('subarea-create-project-btn')?.addEventListener('click', () => {
          openCreateProjectModal(state.activeSubareaId);
        });

        document.querySelectorAll('[data-open-highlight]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = NUCLEO_01_DATA.highlights.find(x => x.id === btn.getAttribute('data-open-highlight'));
            if (item) openModal(`Destaque • ${item.date}`, item.title, `<img src="${item.image}" class="w-full h-44 object-cover rounded-2xl mb-3" /><p>${escapeHtml(item.fullText)}</p>`);
          });
        });

        document.querySelectorAll('[data-open-course]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = NUCLEO_01_DATA.courses.find(x => x.id === btn.getAttribute('data-open-course'));
            if (item) {
              openModal(item.meta, item.title, `
                <img src="${item.image}" class="w-full h-40 object-cover rounded-2xl mb-2" />
                <div class="font-semibold text-white">Ementa do Módulo:</div>
                <ul class="list-disc pl-5 space-y-1 text-slate-300">
                  ${item.modules.map(m => `<li>${escapeHtml(m)}</li>`).join('')}
                </ul>
              `);
            }
          });
        });

        document.querySelectorAll('[data-open-video]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = NUCLEO_01_DATA.videos.find(x => x.id === btn.getAttribute('data-open-video'));
            if (item) openModal(item.meta, item.title, `<img src="${item.image}" class="w-full h-44 object-cover rounded-2xl mb-2" /><p>${escapeHtml(item.summary)}</p>`);
          });
        });

        document.querySelectorAll('[data-open-research]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = NUCLEO_01_DATA.researches.find(x => x.id === btn.getAttribute('data-open-research'));
            if (item) openModal(`Publicação • ${item.date}`, item.title, `<p>${escapeHtml(item.abstract)}</p>`);
          });
        });

        document.querySelectorAll('[data-open-project]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = state.projects.find(x => x.id === btn.getAttribute('data-open-project'));
            if (item) openModal(`Projeto • ${item.stack}`, item.title, `<p><strong>Autor:</strong> ${escapeHtml(item.author)}</p><p>${escapeHtml(item.summary)}</p>`);
          });
        });

        document.getElementById('create-project-cta-btn')?.addEventListener('click', () => openCreateProjectModal());
        document.getElementById('open-create-project-link')?.addEventListener('click', () => openCreateProjectModal());

        document.getElementById('close-assistant-btn')?.addEventListener('click', () => {
          state.assistantOpen = false;
          renderApp();
        });
        document.getElementById('reopen-assistant-btn')?.addEventListener('click', () => {
          state.assistantOpen = true;
          renderApp();
        });

        document.querySelectorAll('[data-quick-prompt]').forEach(btn => {
          btn.addEventListener('click', () => {
            const prompt = btn.getAttribute('data-quick-prompt');
            state.assistantMessages.push({ role: 'user', text: prompt });
            state.assistantMessages.push({ role: 'assistant', text: generateLocalAssistantReply(prompt) });
            renderApp();
          });
        });

        document.getElementById('assistant-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const input = document.getElementById('assistant-input');
          const text = input.value.trim();
          if (!text) return;
          state.assistantMessages.push({ role: 'user', text });
          state.assistantMessages.push({ role: 'assistant', text: generateLocalAssistantReply(text) });
          renderApp();
        });
      }

      function renderApp() {
        renderSidebar();
        renderNotifications();
        const root = document.getElementById('page-root');
        root.innerHTML = state.currentPage === 'subarea'
          ? renderSubcategoriaPage(state.activeSubareaId)
          : renderNucleoHome();
        bindPageEvents();
      }

      // ===================================================================
      // 10. BOOTSTRAP GLOBAL
      // ===================================================================
      document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('open-mobile-sidebar')?.addEventListener('click', () => toggleMobileSidebar(true));
        document.getElementById('close-mobile-sidebar')?.addEventListener('click', () => toggleMobileSidebar(false));
        document.getElementById('mobile-backdrop')?.addEventListener('click', () => toggleMobileSidebar(false));

        document.getElementById('brand-home-btn')?.addEventListener('click', () => {
          state.activeNav = 'inicio';
          state.currentPage = 'home';
          state.activeSubareaId = null;
          renderApp();
        });

        const searchInput = document.getElementById('global-search-input');
        const clearBtn = document.getElementById('clear-search-btn');
        searchInput?.addEventListener('input', (e) => {
          state.searchQuery = e.target.value;
          clearBtn.classList.toggle('hidden', !state.searchQuery);
          if (state.currentPage !== 'home') state.currentPage = 'home';
          renderApp();
        });
        clearBtn?.addEventListener('click', () => {
          state.searchQuery = '';
          searchInput.value = '';
          clearBtn.classList.add('hidden');
          renderApp();
        });

        document.getElementById('notif-toggle-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          document.getElementById('notif-popover').classList.toggle('hidden');
        });
        document.getElementById('mark-notif-read-btn')?.addEventListener('click', () => {
          state.notificationsRead = true;
          renderNotifications();
        });
        document.getElementById('profile-pill-btn')?.addEventListener('click', () => {
          showToast('Perfil local do módulo Núcleo 01.');
        });

        document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
        document.getElementById('app-modal')?.addEventListener('click', (e) => {
          if (e.target.id === 'app-modal') closeModal();
        });

        document.addEventListener('click', () => {
          document.getElementById('notif-popover')?.classList.add('hidden');
        });

        renderApp();
      });
    })();
  </script>
</body>
</html>
