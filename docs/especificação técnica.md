# Especificação de Requisitos e Modelagem de Software — EloLume

**Projeto:** EloLume — *Onde o conhecimento ilumina ideias e conecta mundos*  
**Versão:** 1.0  
**Data:** 13/10/2026  
**Documento:** Especificação de Requisitos de Software (SRS) e Arquitetura (SAD)

## 1. Visão do Produto e Escopo

A **EloLume** é uma plataforma web de aprendizagem, leitura, organização de estudos, projetos educacionais e comunidade, estruturada em torno de um hub central (**Planeta**) conectado a **5 Mundos** temáticos, com acompanhamento gamificado (**Jornada do Conhecimento**) e suporte contextual da assistente de inteligência artificial **Lumi**.

### 1.1 Objetivos do Sistema

- Centralizar a experiência de leitura, anotações, marcações de PDF e projetos educacionais em um único ecossistema web.
- Estimular constância nos estudos por meio de mecânicas de gamificação (XP, níveis, títulos e sequência diária).
- Conectar estudantes e autores por meio de publicações, mensagens diretas e notificações.
- Oferecer assistência inteligente contextualizada via IA (**Lumi**) com segurança, controle de acesso e baixa latência.

### 1.2 Stack Tecnológica Definida

| Camada | Tecnologia | Papel na Arquitetura |
| :--- | :--- | :--- |
| Frontend | Vite + JavaScript Modular (ES Modules) | Build otimizado, separação de módulos e gerenciamento de rotas/estado |
| Estilização | Tailwind CSS (compilado em build-time) | Design system consistente, tema escuro e CSS enxuto em produção |
| Tipografia | Google Fonts (`Inter`, `Lora`) | Hierarquia visual entre interface e leitura editorial |
| Backend Serverless | Vercel Serverless Functions (`/api/*`) | Proxy seguro para chamadas à IA, validação de JWT e controle de taxa |
| Autenticação | Supabase Auth | Cadastro, login, gerenciamento de sessões JWT e recuperação de senha |
| Banco de Dados | Supabase Postgres (com RLS) | Persistência relacional com isolamento por usuário |
| Armazenamento | Supabase Storage | Hospedagem de PDFs, capas de livros e anexos de projetos |
| Inteligência Artificial | Google Gemini API | Motor conversacional da assistente Lumi |
| Versionamento e Deploy | GitHub + Vercel CI/CD | Controle de versão, Preview Deployments e publicação contínua |

## 2. Engenharia de Requisitos

### 2.1 Atores do Sistema

| Ator | Perfil e Responsabilidades |
| :--- | :--- |
| **Estudante / Leitor** | Acessa o Planeta e os 5 Mundos, lê materiais, registra progresso, cria anotações e marcações de PDF, interage com a Lumi e participa da comunidade. |
| **Autor / Criador** | Publica conteúdos, materiais de leitura e projetos educacionais na plataforma, interagindo com a comunidade. |
| **Administrador** | Gerencia permissões, modera publicações, acompanha métricas de uso e supervisiona limites e segurança da plataforma. |
| **Serviços Externos** | Supabase (Auth, Postgres, Storage) e Google Gemini API. |

### 2.2 Requisitos Funcionais (RF)

| ID | Módulo | Descrição | Prioridade |
| :--- | :--- | :--- | :--- |
| **RF-01** | Autenticação e Perfil | Permitir cadastro, login, logout, recuperação de senha e edição de perfil (nome, função, avatar) via sessão autenticada. | Alta |
| **RF-02** | Navegação e Mundos | Permitir navegação entre o **Planeta** (início) e os **5 Mundos**, com sincronização de URL, histórico (`voltar`/`avançar`) e *breadcrumb*. | Alta |
| **RF-03** | Biblioteca e Leitura | Gerenciar catálogo de livros, lista de salvos, progresso percentual/página e marcações em documentos PDF. | Alta |
| **RF-04** | Anotações | Permitir criação, edição, listagem, busca e exclusão de anotações pessoais vinculadas ou não a um livro. | Alta |
| **RF-05** | Projetos Educacionais | Permitir criação, edição, acompanhamento de status e visualização de projetos educacionais. | Média |
| **RF-06** | Comunidade e Mensagens | Suportar publicações por mundo, troca de mensagens diretas pelo drawer lateral e central de notificações. | Média |
| **RF-07** | Gamificação | Calcular e exibir a **Jornada do Conhecimento** (XP acumulado, nível atual, título e sequência diária) com registros auditáveis no servidor. | Média |
| **RF-08** | Assistente Lumi (IA) | Disponibilizar widget conversacional com prompts rápidos e respostas contextuais via API do Gemini intermediada pelo backend. | Alta |
| **RF-09** | Busca Global | Permitir busca unificada no cabeçalho sobre livros, anotações, projetos e publicações. | Média |
| **RF-10** | Sincronização em Nuvem | Persistir os dados do usuário na nuvem e sincronizar o estado entre diferentes dispositivos autenticados. | Alta |

### 2.3 Mapeamento dos Mundos da Plataforma

| Identificador | Nome Oficial | Propósito | Módulos Principais |
| :--- | :--- | :--- | :--- |
| Planeta | Início / Hub Central | Painel inicial, resumo da jornada e acesso rápido aos mundos | Perfil, Gamificação, Notificações |
| Mundo 1 | `[Nome do Mundo 1]` | `[Definir propósito do Mundo 1]` | `[Definir módulos]` |
| Mundo 2 | `[Nome do Mundo 2]` | `[Definir propósito do Mundo 2]` | `[Definir módulos]` |
| Mundo 3 | `[Nome do Mundo 3]` | `[Definir propósito do Mundo 3]` | `[Definir módulos]` |
| Mundo 4 | `[Nome do Mundo 4]` | `[Definir propósito do Mundo 4]` | `[Definir módulos]` |
| Mundo 5 | `[Nome do Mundo 5]` | `[Definir propósito do Mundo 5]` | `[Definir módulos]` |

### 2.4 Requisitos Não Funcionais (RNF)

| ID | Categoria | Especificação |
| :--- | :--- | :--- |
| **RNF-01** | Segurança de Credenciais | Chaves privadas (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) devem residir exclusivamente em variáveis de ambiente no servidor. |
| **RNF-02** | Segurança de Dados | Todas as tabelas relacionais devem operar com **Row Level Security (RLS)** habilitado, validando `auth.uid()`. |
| **RNF-03** | Proteção contra XSS | Conteúdos gerados por usuários e respostas da IA devem ser renderizados de forma segura (`textContent` ou sanitização com **DOMPurify**). |
| **RNF-04** | Desempenho | CSS compilado em build-time, divisão de código por módulo (*code splitting*) e ativos de imagem otimizados (WebP/AVIF) com carregamento sob demanda. |
| **RNF-05** | Controle de Taxa (IA) | O endpoint `/api/lumi` deve validar token JWT e impor *rate limiting* por usuário. |
| **RNF-06** | Manutenibilidade | Arquitetura modular com separação clara entre UI, núcleo de aplicação e serviços, padronizada com ESLint e Prettier. |
| **RNF-07** | Acessibilidade | Conformidade básica com WCAG: contraste adequado, navegação por teclado em modais/popovers, atributos ARIA e respeito a `prefers-reduced-motion`. |
| **RNF-08** | Disponibilidade e Deploy | Build reproduzível (`npm run build`) e publicação contínua via integração GitHub + Vercel. |

### 2.5 Regras de Negócio (RN)

- **RN-01 (Privacidade de Dados Pessoais):** Anotações, progresso de leitura, marcações de PDF e mensagens privadas são visíveis apenas aos participantes autorizados.
- **RN-02 (Integridade da Gamificação):** Eventos de ganho de XP, evolução de nível e atualização de sequência diária devem ser validados e gravados no backend.
- **RN-03 (Separação de Metadados e Binários):** Arquivos PDF, capas e anexos ficam no Supabase Storage; o banco Postgres armazena apenas metadados e referências.
- **RN-04 (Governança da Lumi AI):** O *system prompt*, os limites de tokens e o histórico máximo enviado por requisição são controlados exclusivamente no servidor (`/api/lumi`).
- **RN-05 (Ciclo de Vida de Views):** Cada tela/mundo deve implementar rotinas de montagem (`mount`) e limpeza (`unmount`) para encerrar *event listeners* e evitar vazamento de memória.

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
    subgraph Client["Frontend SPA (Vite + Tailwind + ES Modules)"]
        UI["Camada de Apresentação (Sidebar, Header, Planeta, 5 Mundos, Widget Lumi)"]
        Core["Camada Core (Router History API, Store, Sanitização XSS)"]
        Services["Camada de Serviços (auth.js, db.js, storage.js, lumiClient.js)"]
        Cache["Cache Local (IndexedDB / localStorage leve)"]
    end

    subgraph Serverless["Backend Serverless (Vercel)"]
        LumiAPI["Endpoint /api/lumi (Validação JWT, Rate Limit, System Prompt)"]
    end

    subgraph Cloud["Serviços em Nuvem"]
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

### 3.3 Modelo Entidade-Relacionamento (DER)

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

### 3.4 Diagrama de Sequência — Autenticação e Consulta à Lumi AI

```mermaid
sequenceDiagram
    actor Usuario as Usuário
    participant UI as Widget Lumi (Frontend)
    participant API as Vercel Function (/api/lumi)
    participant Auth as Supabase Auth
    participant Gemini as Google Gemini API

    Usuario->>UI: Envia mensagem no chat da Lumi
    UI->>API: POST /api/lumi (Bearer JWT + prompt + contexto)
    API->>Auth: Valida token JWT da sessão
    alt Token inválido ou expirado
        Auth-->>API: Rejeitado
        API-->>UI: HTTP 401 Unauthorized
        UI-->>Usuario: Solicita autenticação
    else Token válido
        Auth-->>API: user_id confirmado
        API->>API: Aplica rate limit e injeta system prompt
        API->>Gemini: Envia requisição com GEMINI_API_KEY (server-side)
        Gemini-->>API: Retorna resposta gerada
        API-->>UI: HTTP 200 OK
        UI-->>Usuario: Sanitiza e renderiza resposta na interface
    end
```

## 4. Estrutura de Diretórios do Projeto

| Caminho | Responsabilidade |
| :--- | :--- |
| `api/lumi.js` | Função serverless na Vercel para validar JWT e intermediar requisições ao Gemini. |
| `docs/` | Documentação técnica, modelagem de software e registros de decisões arquiteturais (ADRs). |
| `public/assets/` | Imagens estáticas otimizadas (mascote Lumi, ícones e banners). |
| `src/styles/` | Folhas de estilo Tailwind CSS e animações da interface. |
| `src/core/` | Roteador (`router.js`), gerenciamento de estado (`store.js`) e sanitização (`sanitize.js`). |
| `src/services/` | Clientes de integração (`supabase.js`, `auth.js`, `storage.js`, `lumiClient.js`). |
| `src/components/` | Componentes de interface reutilizáveis (Sidebar, Header, Modais, Chat Drawer, Widget Lumi). |
| `src/worlds/` | Módulos independentes para o **Planeta** e os **5 Mundos** com ciclo `mount()`/`unmount()`. |
| `index.html` | Ponto de entrada HTML mínimo da aplicação Vite. |

## 5. Métodos e Técnicas de Engenharia de Software

### 5.1 Modelo de Processo (Iterativo e Incremental)

O desenvolvimento é organizado em ciclos incrementais curtos, garantindo entregas testáveis e publicáveis a cada etapa:

| Iteração | Escopo Principal | Critério de Aceite |
| :--- | :--- | :--- |
| **Iteração 1 — Fundação** | Setup Vite, Tailwind compilado, estrutura de pastas e documentação em `docs/`. | Build limpo e deploy automatizado na Vercel. |
| **Iteração 2 — Núcleo e Navegação** | Roteador (`History API`), Store centralizada, layout base e módulos dos 5 Mundos + Planeta. | Navegação funcional via URL com `mount()`/`unmount()` sem vazamento de eventos. |
| **Iteração 3 — Dados e Segurança** | Supabase Auth, schema Postgres com RLS, Storage e endpoint seguro `/api/lumi`. | Sessões reais, isolamento de dados por usuário e zero chaves expostas no frontend. |
| **Iteração 4 — Qualidade e Polimento** | Sanitização XSS, acessibilidade, ESLint/Prettier e testes dos fluxos críticos. | Checklist de qualidade e segurança aprovado em desktop e mobile. |

### 5.2 Controle de Versão (GitHub Flow)

- **`main`**: branch principal sempre estável e conectada ao ambiente de produção na Vercel.
- **Branches por demanda**: `docs/<assunto>`, `feat/<funcionalidade>`, `fix/<correcao>`, `refactor/<modulo>`.
- **Conventional Commits**:
  - `docs:` criação ou atualização de documentação
  - `feat:` nova funcionalidade
  - `fix:` correção de defeito
  - `refactor:` melhoria interna de código sem alterar comportamento externo
  - `chore:` configuração de build, dependências e ferramentas
- **Pull Requests**: revisão obrigatória e validação no *Preview Deployment* da Vercel antes do merge na `main`.

### 5.3 Definition of Done (DoD)

Uma entrega só é concluída quando:
1. O projeto compila sem erros (`npm run build`) e atende às regras do linter.
2. Nenhuma credencial, token ou chave privada está presente no código-fonte ou histórico Git.
3. Todas as entradas de usuário e respostas de IA passam por sanitização antes de ir ao DOM.
4. As políticas de RLS no Supabase foram verificadas para novas tabelas ou alterações de schema.
5. A documentação em `docs/` foi atualizada para refletir mudanças arquiteturais ou de requisitos.

### 5.4 Matriz de Riscos e Mitigação

| Risco | Impacto | Estratégia de Mitigação |
| :--- | :--- | :--- |
| Exposição de chaves de API no cliente | Alto | Concentrar chamadas ao Gemini em `api/lumi.js` usando variáveis de ambiente na Vercel. |
| Vazamento de dados entre usuários | Alto | Ativar RLS em 100% das tabelas no Supabase e validar políticas em ambiente de testes. |
| Execução de scripts maliciosos (XSS) | Alto | Utilizar `textContent` ou sanitização com DOMPurify em todo conteúdo dinâmico. |
| Degradação de desempenho em dispositivos móveis | Médio | Compilar Tailwind em build-time, servir imagens otimizadas e respeitar `prefers-reduced-motion`. |
| Acoplamento excessivo entre telas | Médio | Isolar cada mundo em módulo próprio dentro de `src/worlds/` comunicando-se via `store.js`. 
