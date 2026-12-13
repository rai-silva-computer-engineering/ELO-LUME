# Especificação Técnica e Modelagem de Software — EloLume

**Plataforma:** EloLume — *Onde o conhecimento ilumina ideias e conecta mundos*  
**Versão da Documentação:** 1.0 (Baseline de Refatoração)  
**Data:** 13/12/2026  
**Status:** Em evolução (transição de protótipo em arquivo único para arquitetura modular)

## 1. Visão Geral do Produto

A **EloLume** é uma plataforma web voltada à leitura, organização de estudos, projetos educacionais, comunidade e aprendizagem gamificada, apoiada pela assistente de inteligência artificial **Lumi**.

### 1.1 Contexto Atual vs. Arquitetura Alvo

| Dimensão | Estado Atual (Protótipo) | Estado Alvo (Produção) |
| :--- | :--- | :--- |
| Organização do código | Monólito em `index.html` único (HTML + CSS + JS IIFE) | Projeto modular com Vite + ES Modules |
| Estilização | Tailwind CSS via Play CDN (`3.4.17`) | Tailwind CSS compilado em build-time |
| Imagens e mídia | Embutidas em Base64 no código-fonte | Arquivos WebP/AVIF em `public/assets/` e Supabase Storage |
| Roteamento e estado | Manipulação manual de DOM em `#world-stage` | Roteador com `History API` + Store centralizada com *cleanup* |
| Autenticação | Perfil padrão e seletor local (`#pop-accounts-list`) | Supabase Auth (JWT, sessões reais, recuperação de senha) |
| Persistência | 9 chaves no `localStorage` (`STORAGE_KEYS`) | Supabase Postgres (com RLS) + cache local sincronizado |
| Integração de IA (Lumi) | Formulário `#ai-chat-form` ("Peça ao Gemini") | Proxy seguro via Vercel Serverless Function (`/api/lumi`) |
| Hospedagem e CI/CD | Deploy manual/protótipo na Vercel | GitHub + deploy automático na Vercel por branch/PR |

## 2. Engenharia de Requisitos

### 2.1 Atores do Sistema

| Ator | Descrição |
| :--- | :--- |
| **Estudante / Leitor** | Consome livros e conteúdos, registra progresso, anotações e marcações de PDF, interage com a Lumi e participa da comunidade. |
| **Autor / Criador** | Publica conteúdos, materiais ou projetos educacionais na plataforma e acompanha interações. |
| **Administrador** | Modera conteúdos, gerencia permissões, monitora limites de uso da IA e saúde da infraestrutura. |
| **Serviços Externos** | Supabase (Auth, Banco Postgres, Storage) e API do Google Gemini (via proxy backend). |

### 2.2 Requisitos Funcionais (RF)

| ID | Módulo | Descrição do Requisito | Prioridade |
| :--- | :--- | :--- | :--- |
| **RF-01** | Autenticação | O sistema deve permitir cadastro, login, logout e recuperação de senha com sessão validada via Supabase Auth. | Alta |
| **RF-02** | Navegação | O sistema deve permitir navegar entre a visão geral (**Planeta**) e os **5 Mundos**, mantendo histórico (`voltar`/`avançar`) e *breadcrumb* sincronizados com a URL. | Alta |
| **RF-03** | Biblioteca e Leitura | O sistema deve gerenciar catálogo de livros, favoritos (`savedBooks`), progresso de leitura (`progress`) e marcações de PDF (`pdfBookmarks`). | Alta |
| **RF-04** | Anotações | O sistema deve permitir criar, editar, listar e excluir anotações (`notes`) vinculadas ao usuário e aos materiais de estudo. | Alta |
| **RF-05** | Projetos Educacionais | O sistema deve permitir criar, visualizar e atualizar projetos educacionais (`eduProjects`). | Média |
| **RF-06** | Comunidade e Mensagens | O sistema deve suportar publicações (`posts`), troca de mensagens pelo drawer lateral (`chats`) e central de notificações. | Média |
| **RF-07** | Gamificação | O sistema deve acompanhar a **Jornada do Conhecimento** (XP, níveis, títulos e sequência/streak diária) com cálculo validado no servidor. | Média |
| **RF-08** | Assistente Lumi (IA) | O sistema deve oferecer chat contextual com a assistente Lumi utilizando a API do Gemini por meio de endpoint seguro no servidor. | Alta |
| **RF-09** | Busca Global | O sistema deve permitir pesquisar conteúdos, livros, notas e publicações a partir do campo de busca no cabeçalho. | Média |
| **RF-10** | Sincronização em Nuvem | O sistema deve persistir dados do usuário na nuvem (Supabase) e sincronizar estado entre diferentes dispositivos. | Alta |

### 2.3 Mapeamento dos 5 Mundos (Preenchimento Pendente)

Como a lógica dos mundos estava na porção truncada do `index.html`, complete a tabela abaixo com o nome e o objetivo de cada mundo antes da Fase 2:

| Mundo | Nome Oficial | Objetivo Principal | Entidades Envolvidas |
| :--- | :--- | :--- | :--- |
| Planeta | Início / Hub Central | Visão geral, atalhos e resumo da jornada | Perfil, XP, Notificações |
| Mundo 1 | `[Nome do Mundo 1]` | `[Descrever objetivo principal]` | `[Ex.: books, progress]` |
| Mundo 2 | `[Nome do Mundo 2]` | `[Descrever objetivo principal]` | `[Ex.: notes, pdfBookmarks]` |
| Mundo 3 | `[Nome do Mundo 3]` | `[Descrever objetivo principal]` | `[Ex.: eduProjects]` |
| Mundo 4 | `[Nome do Mundo 4]` | `[Descrever objetivo principal]` | `[Ex.: posts, chats]` |
| Mundo 5 | `[Nome do Mundo 5]` | `[Descrever objetivo principal]` | `[Preencher]` |

### 2.4 Requisitos Não Funcionais (RNF)

| ID | Categoria | Especificação |
| :--- | :--- | :--- |
| **RNF-01** | Segurança (API) | Chaves privadas (como `GEMINI_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY`) nunca podem ser expostas no frontend, no repositório Git ou no `localStorage`. |
| **RNF-02** | Segurança (Dados) | Todas as tabelas do Supabase devem possuir **Row Level Security (RLS)** ativo, restringindo leitura e escrita ao `auth.uid()` autorizado. |
| **RNF-03** | Segurança (XSS) | Todo conteúdo textual gerado por usuários ou retornado pela IA deve ser renderizado com `textContent` ou sanitizado com **DOMPurify** antes de ir ao DOM. |
| **RNF-04** | Desempenho | O CSS deve ser compilado em build-time (sem Play CDN) e as imagens devem ser servidas como arquivos estáticos otimizados (sem Base64 inline), visando carregamento inicial rápido em redes móveis. |
| **RNF-05** | Manutenibilidade | O código-fonte deve ser modularizado por responsabilidade, sem arquivos monolíticos, com linting (ESLint) e formatação padronizada (Prettier). |
| **RNF-06** | Acessibilidade | Modais, popovers e o widget da Lumi devem suportar navegação por teclado, atributos ARIA adequados e pausar animações sob `prefers-reduced-motion: reduce`. |
| **RNF-07** | Controle de Abuso | O endpoint `/api/lumi` deve exigir token JWT válido e aplicar *rate limiting* por usuário para proteger cota e faturamento. |
| **RNF-08** | Portabilidade e Deploy | O projeto deve compilar com `npm run build` e publicar automaticamente na Vercel a partir do repositório GitHub. |

### 2.5 Regras de Negócio (RN)

- **RN-01 (Isolamento de Conta):** Um usuário autenticado só pode visualizar e alterar suas próprias notas, progresso, marcações de PDF e mensagens privadas.
- **RN-02 (Integridade da Gamificação):** Acúmulo de XP, subida de nível e contagem de sequência (🔥) devem ser registrados e validados no backend, evitando manipulação direta pelo navegador.
- **RN-03 (Limites de Armazenamento):** Arquivos binários (PDFs, capas, anexos de projetos) devem ser armazenados no Supabase Storage; apenas metadados e referências ficam no banco relacional.
- **RN-04 (Governança da IA):** A Lumi deve operar com *system prompt* definido no servidor e tamanho máximo de histórico por requisição para manter latência e custo previsíveis.
- **RN-05 (Versionamento de Schema Local):** Qualquer cache local deve usar versão explícita de schema para permitir migração segura sem quebrar sessões antigas.

## 3. Modelagem de Software

### 3.1 Diagrama de Casos de Uso

```mermaid
flowchart LR
    Estudante["Estudante / Leitor"]
    Autor["Autor / Criador"]

    subgraph EloLume["Plataforma EloLume"]
        UC1("Autenticar e Gerenciar Perfil")
        UC2("Navegar pelo Planeta e 5 Mundos")
        UC3("Ler Livros e Marcar PDFs")
        UC4("Criar e Organizar Anotações")
        UC5("Participar da Comunidade e Chat")
        UC6("Acompanhar Jornada e XP")
        UC7("Consultar Assistente Lumi AI")
        UC8("Publicar e Gerenciar Projetos Educacionais")
    end

    Estudante --> UC1
    Estudante --> UC2
    Estudante --> UC3
    Estudante --> UC4
    Estudante --> UC5
    Estudante --> UC6
    Estudante --> UC7

    Autor --> UC1
    Autor --> UC2
    Autor --> UC5
    Autor --> UC8
```

### 3.2 Arquitetura de Componentes e Camadas

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (Vite + Tailwind + JS Modular)"]
        UI["Camada de Apresentação (Sidebar, Header, 5 Mundos, Lumi UI)"]
        Core["Camada Core (Router History API, Store, Sanitização XSS)"]
        Services["Camada de Serviços (auth.js, db.js, storage.js, lumiClient.js)"]
        Cache["Cache Local Sincronizado (IndexedDB / localStorage leve)"]
    end

    subgraph Vercel["Backend Serverless (Vercel)"]
        LumiAPI["Endpoint /api/lumi (Valida JWT, Rate Limit, System Prompt)"]
    end

    subgraph External["Serviços Gerenciados"]
        SupaAuth["Supabase Auth (JWT e Sessões)"]
        SupaDB["Supabase Postgres (Tabelas + RLS)"]
        SupaStorage["Supabase Storage (PDFs e Imagens)"]
        Gemini["Google Gemini API"]
    end

    UI --> Core
    Core --> Services
    Services --> Cache
    Services --> SupaAuth
    Services --> SupaDB
    Services --> SupaStorage
    Services --> LumiAPI
    LumiAPI --> SupaAuth
    LumiAPI --> Gemini
```

### 3.3 Modelo Entidade-Relacionamento (DER — Mapeamento das Chaves Atuais)

Este modelo traduz as chaves identificadas no protótipo (`books`, `progress`, `notes`, `savedBooks`, `pdfBookmarks`, `posts`, `chats`, `eduProjects`) para tabelas relacionais no Supabase Postgres:

```mermaid
erDiagram
    PROFILES ||--o{ READING_PROGRESS : "registra"
    PROFILES ||--o{ SAVED_BOOKS : "salva"
    PROFILES ||--o{ NOTES : "escreve"
    PROFILES ||--o{ PDF_BOOKMARKS : "marca"
    PROFILES ||--o{ EDU_PROJECTS : "cria"
    PROFILES ||--o{ POSTS : "publica"
    PROFILES ||--o{ MESSAGES : "envia"
    PROFILES ||--o{ XP_EVENTS : "acumula"
    BOOKS ||--o{ READING_PROGRESS : "possui"
    BOOKS ||--o{ SAVED_BOOKS : "referencia"
    BOOKS ||--o{ NOTES : "relaciona"
    BOOKS ||--o{ PDF_BOOKMARKS : "contem"

    PROFILES {
        uuid id PK
        string full_name
        string role
        string avatar_url
        int level
        int xp_total
        int streak_days
        timestamp created_at
    }

    BOOKS {
        uuid id PK
        string title
        string author
        string cover_url
        string file_storage_path
        timestamp created_at
    }

    READING_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        float percent_complete
        int last_page
        timestamp updated_at
    }

    SAVED_BOOKS {
        uuid user_id PK, FK
        uuid book_id PK, FK
        timestamp saved_at
    }

    NOTES {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        string title
        text content
        timestamp updated_at
    }

    PDF_BOOKMARKS {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        int page_number
        string label
        timestamp created_at
    }

    EDU_PROJECTS {
        uuid id PK
        uuid user_id FK
        string title
        text description
        string status
        timestamp updated_at
    }

    POSTS {
        uuid id PK
        uuid author_id FK
        string world_slug
        text body
        timestamp created_at
    }

    MESSAGES {
        uuid id PK
        uuid sender_id FK
        uuid receiver_id FK
        text body
        boolean is_read
        timestamp created_at
    }

    XP_EVENTS {
        uuid id PK
        uuid user_id FK
        string action_type
        int xp_delta
        timestamp created_at
    }
```

### 3.4 Diagrama de Sequência — Fluxo Seguro da Assistente Lumi AI

```mermaid
sequenceDiagram
    actor Usuario as Usuário
    participant UI as Widget Lumi (Frontend)
    participant API as Vercel Function (/api/lumi)
    participant Auth as Supabase Auth
    participant Gemini as Google Gemini API

    Usuario->>UI: Envia pergunta no #ai-chat-form
    UI->>API: POST /api/lumi (Bearer JWT + mensagem + contexto)
    API->>Auth: Valida token JWT do usuário
    alt Token inválido ou expirado
        Auth-->>API: Não autorizado
        API-->>UI: HTTP 401 Unauthorized
        UI-->>Usuario: Solicita novo login
    else Token válido
        Auth-->>API: user_id confirmado
        API->>API: Verifica rate limit e monta system prompt
        API->>Gemini: Chama modelo com GEMINI_API_KEY (server-side)
        Gemini-->>API: Retorna resposta gerada
        API-->>UI: HTTP 200 (resposta sanitizável)
        UI-->>Usuario: Renderiza resposta na Lumi com segurança
    end
```

## 4. Estrutura Modular de Pastas (Alvo)

| Caminho | Responsabilidade |
| :--- | :--- |
| `api/lumi.js` | Função serverless na Vercel para autenticar JWT e intermediar chamadas ao Gemini. |
| `public/assets/` | Imagens estáticas otimizadas (mascote Lumi, capas e banners fora do JS). |
| `src/styles/` | Entrada do Tailwind CSS compilado e estilos específicos das animações da Lumi. |
| `src/core/` | Roteador (`router.js`), gerenciamento de estado (`store.js`) e utilitário de sanitização (`sanitize.js`). |
| `src/services/` | Integrações externas (`supabase.js`, `auth.js`, `storage.js`, `lumiClient.js`). |
| `src/components/` | Componentes reutilizáveis de interface (Sidebar, Header, Modais, Drawer de Mensagens, Widget Lumi). |
| `src/worlds/` | Um módulo dedicado para o **Planeta** e para cada um dos **5 Mundos**, com funções `mount()` e `unmount()`. |
| `docs/` | Documentação de engenharia, diagramas e decisões arquiteturais (ADRs). |

## 5. Métodos e Técnicas de Engenharia de Software

### 5.1 Modelo de Processo (Iterativo e Incremental)

A refatoração segue entregas incrementais curtas para manter a plataforma funcional na Vercel ao final de cada fase:

| Fase | Objetivo Principal | Critério de Conclusão |
| :--- | :--- | :--- |
| **Fase 0 — Documentação** | Consolidar requisitos, modelagem e arquitetura no GitHub. | `docs/` versionada e os 5 Mundos mapeados. |
| **Fase 1 — Base Modular** | Migrar para Vite + Tailwind compilado + assets em `public/assets/`. | Build local e deploy na Vercel funcionando sem Base64 inline. |
| **Fase 2 — Core e Mundos** | Separar os 5 Mundos + Planeta com roteador e store com *cleanup*. | Navegação via URL funcional e sem vazamento de listeners. |
| **Fase 3 — Backend e Segurança** | Implementar `/api/lumi`, Supabase Auth real e tabelas com RLS. | Nenhuma chave sensível no frontend; dados persistindo na nuvem. |
| **Fase 4 — Qualidade** | Sanitização XSS, acessibilidade, ESLint/Prettier e testes básicos. | Checklist de segurança e acessibilidade aprovado. |

### 5.2 Estratégia de Versionamento (GitHub Flow)

- **`main`**: branch sempre estável e conectada ao deploy de produção da Vercel.
- **Branches de trabalho**: criar uma branch curta por tarefa (`docs/especificacao-inicial`, `refactor/setup-vite`, `feat/auth-supabase`, `fix/xss-posts`).
- **Conventional Commits**: padronizar mensagens para facilitar histórico e revisão:
  - `docs:` criação ou atualização de documentação
  - `feat:` nova funcionalidade
  - `fix:` correção de bug
  - `refactor:` reestruturação de código sem alterar comportamento
  - `chore:` configuração de build, dependências ou ferramentas
- **Pull Requests**: revisar cada entrega antes de mesclar na `main`, aproveitando os *Preview Deployments* automáticos da Vercel para testar antes de publicar.

### 5.3 Definition of Done (DoD)

Uma tarefa só é considerada concluída quando:
1. O código compila sem erros (`npm run build`) e passa no linter.
2. Não existem chaves privadas, segredos ou dados sensíveis expostos no commit.
3. Entradas de usuário e respostas de IA são sanitizadas antes da renderização.
4. O *Preview Deployment* da Vercel foi testado em desktop e mobile.
5. A documentação em `docs/` foi atualizada caso a arquitetura ou o banco de dados tenha mudado.

### 5.4 Matriz de Riscos Técnicos

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| Exposição da chave da API do Gemini no frontend | Alto | Mover todas as chamadas para `api/lumi.js` usando variáveis de ambiente na Vercel. |
| Acesso indevido a dados de outros usuários no Supabase | Alto | Ativar RLS em 100% das tabelas e testar políticas com dois usuários distintos. |
| Injeção de código (XSS) em posts, notas ou chat | Alto | Eliminar `innerHTML` não sanitizado e adotar `textContent` / DOMPurify. |
| Quebra da plataforma durante a migração do arquivo único | Médio | Trabalhar em branches separadas com Preview Deployments na Vercel antes do merge na `main`. |
| Estouro de cota ou perda de dados no `localStorage` | Médio | Migrar fonte de verdade para Supabase Postgres/Storage e limitar uso local a cache leve. |

