# Documento de Arquitetura de Software e Modelo de Dados — EloLume

**Arquivo:** `docs/02-arquitetura-e-der.md`

**Projeto:** EloLume — *Onde o conhecimento ilumina ideias e conecta mundos*

**Versão:** 1.0

**Data:** 13/12/2026

## 1. Visão Arquitetural

A arquitetura da **EloLume** segue o padrão **SPA Modular + BFF Serverless + BaaS (Backend-as-a-Service)**, separando a interface de usuário (Vite + ES Modules + Tailwind CSS), o gateway de inteligência artificial (Vercel Serverless Functions) e a camada gerenciada de autenticação, banco relacional e armazenamento de arquivos (Supabase).

### 1.1 Diagrama de Contêineres (C4 — Nível 2)

```
flowchart TB
    Usuario["Usuário (Estudante / Autor / Admin)"]

    subgraph Vercel["Infraestrutura Vercel"]
        SPA["Aplicação Web SPA (Vite + Tailwind + ES Modules)"]
        BFF["API Serverless (/api/lumi)"]
    end

    subgraph Supabase["Plataforma Supabase"]
        Auth["Supabase Auth (JWT / OAuth / E-mail)"]
        DB["Supabase Postgres (Banco Relacional + RLS)"]
        Storage["Supabase Storage (PDFs, Capas, Anexos)"]
    end

    Gemini["Google Gemini API"]

    Usuario -->|"HTTPS (UI e Navegação)"| SPA
    SPA -->|"Autenticação e Sessão JWT"| Auth
    SPA -->|"Consultas e Mutações (RLS)"| DB
    SPA -->|"Upload / URLs Assinadas"| Storage
    SPA -->|"POST /api/lumi (Bearer JWT)"| BFF
    BFF -->|"Validação de Token JWT"| Auth
    BFF -->|"Prompt + Contexto (API Key Server-Side)"| Gemini

```

## 2. Arquitetura Interna do Frontend

O frontend é organizado em quatro camadas desacopladas para facilitar manutenção, testes e evolução independente de cada módulo:

| Camada | Diretório | Responsabilidade | 
| ----- | ----- | ----- | 
| **Apresentação (UI)** | `src/components/` e `src/worlds/` | Renderização de layout (Sidebar, Header, Drawer de Mensagens, Modais, Widget Lumi) e das telas do Planeta e dos 5 Mundos. | 
| **Núcleo (Core)** | `src/core/` | Roteamento (`router.js`), estado global reativo (`store.js`) e sanitização HTML (`sanitize.js`). | 
| **Serviços** | `src/services/` | Comunicação com Supabase (`supabase.js`, `auth.js`, `db.js`, `storage.js`) e com o backend da IA (`lumiClient.js`). | 
| **Estilos e Ativos** | `src/styles/` e `public/assets/` | CSS compilado pelo Tailwind em build-time, animações condicionadas a `prefers-reduced-motion` e imagens otimizadas (WebP/AVIF). | 

### 2.1 Contrato de Ciclo de Vida dos Mundos (`mount` / `unmount`)

Cada tela em `src/worlds/` (o **Planeta** e os **5 Mundos**) exporta um módulo padronizado que encapsula seus próprios *event listeners* e assinaturas da *store*, garantindo limpeza de memória a cada troca de rota:

```
// Contrato padrão de módulo de mundo (src/worlds/<mundo>.js)
export function mount(container, { store, services, params }) {
  const controller = new AbortController();
  const { signal } = controller;

  // Renderização segura e registro de eventos usando { signal }
  // Assinaturas da store retornam função unsubscribe()

  return function unmount() {
    controller.abort();
    // Cancelar assinaturas da store e limpar timers/animações
  };
}

```

### 2.2 Roteamento e Gestão de Estado

* **`src/core/router.js`**: utiliza a `History API` (`pushState`, `popstate`) para sincronizar URL, *breadcrumb* e histórico (`voltar`/`avançar`). Ao trocar de rota, executa o `unmount()` da tela atual antes de montar a próxima.

* **`src/core/store.js`**: mantém o estado em memória da sessão (perfil autenticado, mundo ativo, contadores de notificações/mensagens, cache leve de leitura) usando padrão *pub/sub* para atualizar apenas os componentes inscritos.

* **`src/core/sanitize.js`**: encapsula **DOMPurify** para sanitizar qualquer conteúdo rico gerado por usuários (notas, posts, mensagens) ou retornado pela Lumi AI antes de inserção no DOM.

## 3. Arquitetura de Segurança e Integração de IA

### 3.1 Segregação de Variáveis de Ambiente

| Variável | Escopo | Exposta ao Navegador? | Finalidade | 
| ----- | ----- | ----- | ----- | 
| `VITE_SUPABASE_URL` | Frontend | Sim (pública) | Endereço do projeto Supabase | 
| `VITE_SUPABASE_ANON_KEY` | Frontend | Sim (pública, protegida por RLS) | Chave anônima do cliente Supabase | 
| `GEMINI_API_KEY` | Backend Vercel | **Não** | Autenticação na API do Google Gemini em `/api/lumi` | 
| `SUPABASE_SERVICE_ROLE_KEY` | Backend (se necessário) | **Não** | Operações administrativas restritas no servidor | 

### 3.2 Contrato do Endpoint `/api/lumi`

* **Método e Rota:** `POST /api/lumi`

* **Cabeçalhos obrigatórios:** `Authorization: Bearer <supabase_access_token>` e `Content-Type: application/json`

* **Corpo da requisição:**

  ```
  {
    "message": "Explique o conceito principal deste capítulo.",
    "context": {
      "world": "biblioteca",
      "bookId": "uuid-opcional"
    },
    "history": [
      { "role": "user", "text": "..." },
      { "role": "model", "text": "..." }
    ]
  }
  
  ```

* **Respostas padronizadas:**

  * `200 OK`: `{ "reply": "...", "usage": { "tokens": 0 } }`

  * `400 Bad Request`: payload inválido ou mensagem vazia/acima do limite

  * `401 Unauthorized`: token JWT ausente, inválido ou expirado

  * `429 Too Many Requests`: usuário excedeu o limite de requisições por janela de tempo

  * `502 Bad Gateway`: indisponibilidade temporária do provedor de IA

## 4. Modelo de Dados (DER)

```
erDiagram
    PROFILES ||--o{ READING_PROGRESS : "registra"
    PROFILES ||--o{ SAVED_BOOKS : "salva"
    PROFILES ||--o{ NOTES : "escreve"
    PROFILES ||--o{ PDF_BOOKMARKS : "marca"
    PROFILES ||--o{ EDU_PROJECTS : "cria"
    PROFILES ||--o{ POSTS : "publica"
    PROFILES ||--o{ MESSAGES : "envia"
    PROFILES ||--o{ NOTIFICATIONS : "recebe"
    PROFILES ||--o{ XP_EVENTS : "acumula"
    BOOKS ||--o{ READING_PROGRESS : "possui"
    BOOKS ||--o{ SAVED_BOOKS : "referencia"
    BOOKS ||--o{ NOTES : "relaciona"
    BOOKS ||--o{ PDF_BOOKMARKS : "contem"

    PROFILES {
        uuid id PK
        text full_name
        text role
        text avatar_url
        int level
        int xp_total
        int streak_days
        timestamptz created_at
    }

    BOOKS {
        uuid id PK
        text title
        text author
        text cover_url
        text file_storage_path
        timestamptz created_at
    }

    READING_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        numeric percent_complete
        int last_page
        timestamptz updated_at
    }

    SAVED_BOOKS {
        uuid user_id PK, FK
        uuid book_id PK, FK
        timestamptz saved_at
    }

    NOTES {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        text title
        text content
        timestamptz updated_at
    }

    PDF_BOOKMARKS {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        int page_number
        text label
        timestamptz created_at
    }

    EDU_PROJECTS {
        uuid id PK
        uuid user_id FK
        text title
        text description
        text status
        timestamptz updated_at
    }

    POSTS {
        uuid id PK
        uuid author_id FK
        text world_slug
        text body
        timestamptz created_at
    }

    MESSAGES {
        uuid id PK
        uuid sender_id FK
        uuid receiver_id FK
        text body
        boolean is_read
        timestamptz created_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        text type
        text title
        text body
        boolean is_read
        timestamptz created_at
    }

    XP_EVENTS {
        uuid id PK
        uuid user_id FK
        text action_type
        int xp_delta
        timestamptz created_at
    }

```

## 5. Schema SQL Base e Políticas RLS (Supabase Postgres)

Script completo para criação das 11 tabelas, trigger de provisionamento de perfil, índices e políticas **Row Level Security (RLS)** consistentes com `RN-01`, `RN-02` e `US-01` a `US-10`:

```
-- 1. Perfis (vinculados ao auth.users do Supabase)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'Estudante',
  avatar_url text,
  level integer not null default 1,
  xp_total integer not null default 0,
  streak_days integer not null default 0,
  created_at timestamptz not null default now()
);

-- Trigger automático: cria o perfil ao registrar novo usuário (US-01)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Catálogo de Livros
create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  cover_url text,
  file_storage_path text,
  created_at timestamptz not null default now()
);

-- 3. Progresso de Leitura
create table public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  percent_complete numeric(5,2) not null default 0 check (percent_complete >= 0 and percent_complete <= 100),
  last_page integer not null default 1 check (last_page >= 1),
  updated_at timestamptz not null default now(),
  unique (user_id, book_id)
);

-- 4. Livros Salvos
create table public.saved_books (
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

-- 5. Anotações
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  title text not null,
  content text not null,
  updated_at timestamptz not null default now()
);

-- 6. Marcações de PDF
create table public.pdf_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  page_number integer not null check (page_number >= 1),
  label text,
  created_at timestamptz not null default now()
);

-- 7. Projetos Educacionais
create table public.edu_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'em_andamento',
  updated_at timestamptz not null default now()
);

-- 8. Publicações da Comunidade
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  world_slug text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- 9. Mensagens Diretas
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 10. Notificações (US-06)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 11. Eventos de Gamificação (escrita restrita a RPC/servidor — RN-02 / US-07)
create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  action_type text not null,
  xp_delta integer not null check (xp_delta > 0),
  created_at timestamptz not null default now()
);

-- Índices para consultas frequentes
create index idx_notes_user on public.notes(user_id);
create index idx_progress_user on public.reading_progress(user_id);
create index idx_posts_world on public.posts(world_slug, created_at desc);
create index idx_messages_participants on public.messages(sender_id, receiver_id, created_at desc);
create index idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

-- Proteção por coluna em profiles (impede adulteração de XP, nível, streak e role pelo cliente)
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

-- Habilitação obrigatória de RLS em 100% das tabelas
alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.reading_progress enable row level security;
alter table public.saved_books enable row level security;
alter table public.notes enable row level security;
alter table public.pdf_bookmarks enable row level security;
alter table public.edu_projects enable row level security;
alter table public.posts enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.xp_events enable row level security;

-- Políticas RLS
create policy "Perfis visíveis para usuários autenticados"
  on public.profiles for select to authenticated using (true);

create policy "Usuário atualiza apenas o próprio perfil (colunas permitidas)"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "Livros visíveis para usuários autenticados"
  on public.books for select to authenticated using (true);

create policy "Usuário gerencia apenas o próprio progresso"
  on public.reading_progress for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Usuário gerencia apenas os próprios livros salvos"
  on public.saved_books for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Usuário gerencia apenas as próprias notas"
  on public.notes for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Usuário gerencia apenas as próprias marcações de PDF"
  on public.pdf_bookmarks for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Projetos educacionais visíveis para usuários autenticados"
  on public.edu_projects for select to authenticated using (true);

create policy "Usuário cria, edita e exclui apenas os próprios projetos"
  on public.edu_projects for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Publicações visíveis para usuários autenticados"
  on public.posts for select to authenticated using (true);

create policy "Usuário gerencia apenas as próprias publicações"
  on public.posts for all to authenticated
  using (auth.uid() = author_id) with check (auth.uid() = author_id);

create policy "Mensagens visíveis apenas para remetente e destinatário"
  on public.messages for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Usuário envia mensagens apenas em seu próprio nome"
  on public.messages for insert to authenticated
  with check (auth.uid() = sender_id);

create policy "Destinatário pode marcar mensagem como lida"
  on public.messages for update to authenticated
  using (auth.uid() = receiver_id) with check (auth.uid() = receiver_id);

create policy "Usuário visualiza e atualiza apenas as próprias notificações"
  on public.notifications for select to authenticated
  using (auth.uid() = user_id);

create policy "Usuário marca apenas as próprias notificações como lidas"
  on public.notifications for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Usuário consulta apenas os próprios eventos de XP"
  on public.xp_events for select to authenticated
  using (auth.uid() = user_id);

```

## 6. Estratégia de Armazenamento (Supabase Storage)

| Bucket | Acesso | Conteúdo | Política | 
| ----- | ----- | ----- | ----- | 
| `avatars` | Público (leitura) | Fotos de perfil | Escrita restrita à pasta `<auth.uid()>/` | 
| `book-covers` | Público (leitura) | Capas otimizadas de livros | Escrita restrita a Autores/Admins | 
| `book-files` | Privado | PDFs e materiais de leitura | Leitura via URL assinada com expiração curta para autenticados | 
| `project-attachments` | Privado | Anexos de projetos educacionais | Leitura e escrita restritas ao proprietário ou colaboradores autorizados | 

## 7. Estrutura de Diretórios do Repositório

```
elolume/
├── api/
│   └── lumi.js                   # Vercel Serverless Function (proxy seguro Gemini)
├── docs/
│   ├── ESPECIFICACAO_TECNICA.md  # SRS e SAD consolidados
│   ├── 01-requisitos.md          # MoSCoW, User Stories, BDD e Rastreabilidade
│   ├── 02-arquitetura-e-der.md   # Arquitetura, DER, SQL e políticas RLS
│   └── adr/                      # Architecture Decision Records
├── public/
│   └── assets/                   # Mascote Lumi e imagens estáticas (WebP/AVIF)
├── src/
│   ├── components/               # Sidebar, Header, Modais, Chat Drawer, Widget Lumi
│   ├── core/                     # router.js, store.js, sanitize.js
│   ├── services/                 # supabase.js, auth.js, db.js, storage.js, lumiClient.js
│   ├── styles/                   # main.css (Tailwind), lumi-animations.css
│   ├── worlds/                   # planeta.js + 5 módulos de mundos
│   └── main.js                   # Bootstrap da aplicação
├── index.html                    # Entrada HTML mínima do Vite
├── package.json
└── README.md

```
