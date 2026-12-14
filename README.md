# EloLume

**Onde o conhecimento ilumina ideias e conecta mundos.**

A **EloLume** é um **ecossistema digital** de leitura, organização de estudos, produtos educacionais, comunidade e aprendizagem gamificada, iniciado na web e arquitetado para expansão multiplataforma (futuros aplicativos). O ecossistema é organizado a partir de um hub central (**Universo**) que conecta **5 Mundos** — sub-ecossistemas temáticos independentes e extensíveis — todos apoiados pela assistente de inteligência artificial **LumiAI**.

## Principais Funcionalidades

* **Universo e 5 Mundos:** hub central de visão geral do ecossistema conectado a 5 sub-ecossistemas temáticos independentes, com navegação fluida sincronizada com a URL, histórico e *breadcrumb*.

* **Biblioteca e Leitura:** catálogo de livros, favoritos, progresso de leitura e marcações de PDF.

* **Anotações e Produtos Educacionais:** gestão pessoal de notas vinculadas aos estudos e criação/acompanhamento de produtos e projetos educacionais.

* **Comunidade e Mensagens:** publicações por mundo, mensagens diretas e central de notificações.

* **Jornada do Conhecimento:** sistema de gamificação com XP, níveis e sequência diária validados no servidor.

* **Assistente LumiAI:** chat contextual integrado à API do Google Gemini por meio de proxy serverless autenticado.

## Stack Tecnológica

| Camada | Tecnologia | 
| ----- | ----- | 
| Frontend Web | Vite, JavaScript Modular (ES Modules), Tailwind CSS | 
| Backend Serverless | Vercel Serverless Functions (`/api/lumi`) | 
| Autenticação | Supabase Auth (JWT) | 
| Banco de Dados | Supabase Postgres com Row Level Security (RLS) | 
| Armazenamento | Supabase Storage | 
| Inteligência Artificial | Google Gemini API (**LumiAI**) | 
| CI/CD e Hospedagem | GitHub + Vercel | 

## Estrutura do Projeto

```
elolume/
├── api/                  # Funções serverless na Vercel (ex.: /api/lumi)
├── docs/                 # Documentação técnica, requisitos, arquitetura e ADRs
├── public/assets/        # Imagens e ativos estáticos otimizados
├── src/
│   ├── components/       # Sidebar, Header, Modais, Chat Drawer e Widget LumiAI
│   ├── core/             # Router (History API), Store e sanitização XSS
│   ├── services/         # Clientes Supabase e API da LumiAI
│   ├── styles/           # Estilos Tailwind e animações
│   ├── worlds/           # universo.js + módulos independentes dos 5 Mundos
│   └── main.js           # Ponto de entrada da aplicação
├── index.html
├── package.json
└── README.md

```

## Como Executar Localmente

### Pré-requisitos

* Node.js 18+ e npm

* Conta configurada no [Supabase](https://www.google.com/search?q=https%3A%2F%2Fsupabase.com) e chave da API do [Google Gemini](https://www.google.com/search?q=https%3A%2F%2Fai.google.dev)

### 1. Clonar o repositório e instalar dependências

```
git clone <URL_DO_REPOSITORIO>
cd elolume
npm install

```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto (nunca envie este arquivo ao Git):

```
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_anon_key_do_supabase
GEMINI_API_KEY=sua_chave_privada_do_gemini

```

### 3. Configurar o banco de dados

Execute o script SQL de criação das tabelas, trigger e políticas RLS descrito em [docs/02-arquitetura-e-der.md](https://www.google.com/search?q=docs%2F02-arquitetura-e-der.md) no SQL Editor do Supabase.

### 4. Iniciar o ambiente de desenvolvimento

```
npm run dev

```

Para gerar o build de produção:

```
npm run build

```

## Documentação

Toda a especificação de engenharia e modelagem do ecossistema está organizada em `docs/`:

* [Especificação Técnica e Modelagem (docs/ESPECIFICACAO_TECNICA.md)](https://www.google.com/search?q=docs%2FESPECIFICACAO_TECNICA.md) — visão do produto, requisitos, diagramas e processo de engenharia.

* [Engenharia de Requisitos (docs/01-requisitos.md)](https://www.google.com/search?q=docs%2F01-requisitos.md) — priorização MoSCoW, Histórias de Usuário, critérios BDD e Matriz de Rastreabilidade.

* [Arquitetura e Modelo de Dados (docs/02-arquitetura-e-der.md)](https://www.google.com/search?q=docs%2F02-arquitetura-e-der.md) — diagrama C4, camadas do frontend, contrato `/api/lumi`, DER, SQL e políticas RLS.

## Fluxo de Contribuição

O repositório adota **GitHub Flow** com **Conventional Commits** (`docs:`, `feat:`, `fix:`, `refactor:`, `chore:`). Alterações devem ser abertas via Pull Request para validação automática no *Preview Deployment* da Vercel antes do merge na branch `main`.
