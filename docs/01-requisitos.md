# Documento de Engenharia de Requisitos — EloLume

**Arquivo:** `docs/01-requisitos.md`  
**Projeto:** EloLume — *Onde o conhecimento ilumina ideias e conecta mundos*  
**Versão:** 1.0  
**Data:** 13/12/2026

## 1. Objetivo deste Documento

Este documento detalha os requisitos funcionais e não funcionais da plataforma **EloLume**, traduzindo o escopo da especificação técnica em **Histórias de Usuário**, **Critérios de Aceitação (BDD)**, **Priorização MoSCoW** e **Matriz de Rastreabilidade**, prontos para orientar o desenvolvimento, a abertura de *Issues* no GitHub e os testes de aceite.

## 2. Priorização de Escopo (Matriz MoSCoW)

| Classificação | Requisitos Incluídos | Critério de Entrega |
| :--- | :--- | :--- |
| **Must Have (Obrigatório no MVP)** | `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-08`, `RF-10`, `RNF-01`, `RNF-02`, `RNF-03`, `RNF-04`, `RNF-05`, `RNF-08` | Plataforma segura no ar com login real, navegação por URL, biblioteca/notas persistidas na nuvem e Lumi AI via backend. |
| **Should Have (Alta prioridade pós-MVP)** | `RF-05`, `RF-06`, `RF-07`, `RF-09`, `RNF-06`, `RNF-07` | Projetos educacionais, comunidade/mensagens, gamificação validada no servidor, busca global e acessibilidade completa. |
| **Could Have (Desejável)** | Modo offline avançado com fila de sincronização, notificações push e personalização de temas | Evoluções incrementais após estabilização do núcleo. |
| **Won't Have (Fora da v1.0)** | Aplicativo mobile nativo (iOS/Android), pagamentos/assinaturas e moderação automatizada por IA | Reservado para versões futuras do roadmap. |

## 3. Histórias de Usuário e Critérios de Aceitação

### US-01 — Autenticação e Gerenciamento de Sessão (`RF-01`)
**Como** usuário da EloLume, **quero** criar conta, fazer login e manter minha sessão autenticada com segurança, **para** acessar meus estudos em qualquer dispositivo sem expor meus dados.

- **Critério 1 (Login válido):** *Dado* que possuo cadastro ativo, *quando* informo e-mail e senha corretos, *então* o Supabase Auth emite um JWT válido e sou redirecionado ao Planeta com meu perfil carregado.
- **Critério 2 (Credenciais inválidas):** *Dado* que informo senha incorreta, *quando* tento autenticar, *então* o sistema exibe mensagem de erro genérica sem vazar se o e-mail existe ou não.
- **Critério 3 (Logout e proteção de rota):** *Dado* que encerro a sessão, *quando* tento acessar dados privados, *então* a sessão local é limpa e o acesso às rotas protegidas é bloqueado.

### US-02 — Navegação entre o Planeta e os 5 Mundos (`RF-02`)
**Como** usuário autenticado, **quero** alternar entre o Planeta e os 5 Mundos mantendo a URL e o histórico sincronizados, **para** navegar com fluidez usando tanto a interface quanto os botões do navegador.

- **Critério 1 (Roteamento por URL):** *Dado* que clico em um mundo na barra lateral, *quando* a tela muda, *então* a URL, o *breadcrumb* e o conteúdo principal são atualizados sem recarregar a página.
- **Critério 2 (Limpeza de memória):** *Dado* que saio de um mundo para outro, *quando* o módulo anterior é desmontado (`unmount`), *então* seus *event listeners* temporários são removidos.

### US-03 — Biblioteca, Progresso de Leitura e Marcações de PDF (`RF-03`)
**Como** estudante/leitor, **quero** salvar livros, acompanhar meu percentual de leitura e marcar páginas em PDFs, **para** retomar exatamente de onde parei.

- **Critério 1 (Salvar favorito):** *Dado* que visualizo um livro no catálogo, *quando* clico em salvar, *então* o registro é gravado na tabela `saved_books` vinculado ao meu `auth.uid()`.
- **Critério 2 (Persistência de progresso):** *Dado* que avanço páginas em um livro, *quando* reabro o material em outro dispositivo, *então* o leitor restaura a última página e o percentual salvo em `reading_progress`.
- **Critério 3 (Marcações de PDF):** *Dado* que adiciono um marcador em uma página de PDF, *quando* consulto meus marcadores, *então* o item aparece listado com rótulo e número da página.

### US-04 — Criação e Organização de Anotações (`RF-04`)
**Como** estudante/leitor, **quero** criar, editar e excluir anotações pessoais vinculadas ou não a um livro, **para** consolidar meu aprendizado.

- **Critério 1 (CRUD autenticado):** *Dado* que salvo uma nova anotação, *quando* a operação conclui, *então* a nota é persistida na tabela `notes` e aparece imediatamente na listagem.
- **Critério 2 (Segurança contra XSS):** *Dado* que insiro tags HTML ou `<script>` no texto da nota, *quando* a nota é exibida, *então* o conteúdo é renderizado como texto seguro ou sanitizado, sem executar código.
- **Critério 3 (Isolamento RLS):** *Dado* que outro usuário consulta a tabela `notes`, *quando* tenta ler um ID que não lhe pertence, *então* o banco bloqueia o retorno via RLS.

### US-05 — Gestão de Projetos Educacionais (`RF-05`)
**Como** estudante ou autor, **quero** cadastrar e atualizar projetos educacionais com título, descrição e status, **para** organizar e compartilhar iniciativas de estudo.

- **Critério 1 (Criação e status):** *Dado* que preencho título e descrição válidos, *quando* salvo o projeto, *então* ele é registrado em `edu_projects` com status inicial definido e data de atualização.
- **Critério 2 (Edição autorizada):** *Dado* que sou o criador do projeto, *quando* altero seu status ou descrição, *então* a atualização é persistida apenas para o proprietário autenticado.

### US-06 — Comunidade, Mensagens Diretas e Notificações (`RF-06`)
**Como** membro da plataforma, **quero** publicar conteúdos na comunidade, trocar mensagens pelo drawer lateral e receber notificações, **para** colaborar com outros estudantes e autores.

- **Critério 1 (Publicação por mundo):** *Dado* que escrevo uma publicação em um mundo específico, *quando* envio, *então* o post é salvo em `posts` com `world_slug` e exibido de forma sanitizada.
- **Critério 2 (Mensagens privadas):** *Dado* que envio uma mensagem direta, *quando* ela é gravada em `messages`, *então* apenas remetente e destinatário conseguem lê-la via RLS.
- **Critério 3 (Indicador de não lidas):** *Dado* que possuo mensagens ou alertas pendentes, *quando* abro a conversa ou notificação, *então* o estado `is_read` é atualizado e o contador no cabeçalho é recalculado.

### US-07 — Jornada do Conhecimento e Gamificação (`RF-07`)
**Como** estudante, **quero** acumular XP, subir de nível e manter minha sequência diária ao concluir ações de estudo, **para** acompanhar minha evolução.

- **Critério 1 (Registro no servidor):** *Dado* que concluo uma ação elegível (ex.: progresso de leitura ou criação de nota), *quando* o evento é processado, *então* um registro é criado em `xp_events` e o total em `profiles` é recalculado no servidor.
- **Critério 2 (Integridade):** *Dado* que um cliente tenta alterar `xp_total` ou `level` diretamente pelo navegador, *quando* envia a requisição, *então* a política do banco recusa a alteração direta.

### US-08 — Assistente de Inteligência Artificial Lumi (`RF-08`)
**Como** usuário autenticado, **quero** conversar com a assistente Lumi usando prompts livres ou atalhos rápidos, **para** tirar dúvidas sobre meus estudos sem sair da plataforma.

- **Critério 1 (Proxy seguro):** *Dado* que envio uma pergunta no widget da Lumi, *quando* o frontend chama `POST /api/lumi`, *então* a chave `GEMINI_API_KEY` permanece exclusivamente no servidor da Vercel.
- **Critério 2 (Validação de sessão e limite):** *Dado* que uma requisição chega a `/api/lumi` sem JWT válido ou acima do limite de taxa, *quando* o servidor processa, *então* retorna `HTTP 401` (não autorizado) ou `HTTP 429` (limite excedido).
- **Critério 3 (Renderização segura):** *Dado* que a Lumi retorna uma resposta formatada, *quando* exibida no chat, *então* o texto é sanitizado antes de entrar no DOM.

### US-09 — Busca Global (`RF-09`)
**Como** usuário, **quero** pesquisar por palavra-chave no campo de busca do cabeçalho, **para** localizar rapidamente livros, anotações, projetos e publicações.

- **Critério 1 (Resultados filtrados):** *Dado* que digito um termo com 2 ou mais caracteres, *quando* a busca é executada (com *debounce*), *então* o sistema retorna resultados agrupados por categoria respeitando as permissões do usuário.
- **Critério 2 (Estado vazio):** *Dado* que nenhum item corresponde ao termo, *quando* a consulta termina, *então* uma mensagem clara de "nenhum resultado encontrado" é exibida.

### US-10 — Sincronização em Nuvem (`RF-10`)
**Como** usuário que acessa de múltiplos dispositivos, **quero** que meus dados sejam salvos automaticamente na nuvem, **para** não depender do armazenamento local de um único navegador.

- **Critério 1 (Fonte de verdade):** *Dado* que altero progresso, notas ou favoritos no computador, *quando* faço login no celular, *então* os mesmos dados são carregados do Supabase Postgres.
- **Critério 2 (Tratamento de falha de rede):** *Dado* que ocorre erro temporário de conexão ao salvar, *quando* a requisição falha, *então* o sistema notifica o usuário via toast e evita perda silenciosa dos dados.

## 4. Detalhamento Funcional dos 5 Mundos

Preencher esta tabela com o escopo exato de cada mundo para gerar as *Issues* específicas de `src/worlds/`:

| Mundo | Nome Oficial | Ações Principais do Usuário | Regras Específicas |
| :--- | :--- | :--- | :--- |
| Mundo 1 | `[Nome do Mundo 1]` | `[Listar ações]` | `[Definir regras]` |
| Mundo 2 | `[Nome do Mundo 2]` | `[Listar ações]` | `[Definir regras]` |
| Mundo 3 | `[Nome do Mundo 3]` | `[Listar ações]` | `[Definir regras]` |
| Mundo 4 | `[Nome do Mundo 4]` | `[Listar ações]` | `[Definir regras]` |
| Mundo 5 | `[Nome do Mundo 5]` | `[Listar ações]` | `[Definir regras]` |

## 5. Requisitos Não Funcionais e Critérios de Verificação

| ID | Requisito | Como Verificar (Teste Objetivo) |
| :--- | :--- | :--- |
| **RNF-01** | Zero segredos no frontend | Inspecionar bundle gerado em `dist/` e aba Network: nenhuma ocorrência de `GEMINI_API_KEY` ou `service_role`. |
| **RNF-02** | Isolamento via RLS | Executar teste automatizado/manual com 2 usuários distintos tentando ler/atualizar registros alheios no Supabase. |
| **RNF-03** | Proteção contra XSS | Inserir payloads como `<img src=x onerror=alert(1)>` em notas, posts e chat e validar ausência de execução. |
| **RNF-04** | Desempenho de entrega | Rodar Lighthouse em build de produção na Vercel: CSS compilado, sem Play CDN e imagens otimizadas. |
| **RNF-05** | Rate limiting na IA | Disparar requisições acima do limite configurado em `/api/lumi` e confirmar retorno `HTTP 429`. |
| **RNF-06** | Manutenibilidade | Rodar ESLint e Prettier sem erros no pipeline e manter módulos separados por camada. |
| **RNF-07** | Acessibilidade | Navegar por modais, sidebar e widget da Lumi usando apenas teclado (`Tab`/`Esc`) e testar `prefers-reduced-motion`. |
| **RNF-08** | CI/CD reproduzível | Abrir Pull Request no GitHub e confirmar geração automática de *Preview Deployment* funcional na Vercel. |

## 6. Matriz de Rastreabilidade

| Requisito | História | Tabelas / Serviços | Módulos no Código |
| :--- | :--- | :--- | :--- |
| `RF-01` | `US-01` | Supabase Auth, `profiles` | `src/services/auth.js`, `src/components/` |
| `RF-02` | `US-02` | — | `src/core/router.js`, `src/worlds/` |
| `RF-03` | `US-03` | `books`, `saved_books`, `reading_progress`, `pdf_bookmarks`, Storage | `src/services/db.js`, `src/services/storage.js` |
| `RF-04` | `US-04` | `notes` | `src/services/db.js`, `src/core/sanitize.js` |
| `RF-05` | `US-05` | `edu_projects` | `src/services/db.js`, `src/worlds/` |
| `RF-06` | `US-06` | `posts`, `messages` | `src/components/`, `src/services/db.js` |
| `RF-07` | `US-07` | `xp_events`, `profiles` | `src/components/`, backend/RPC Supabase |
| `RF-08` | `US-08` | `/api/lumi`, Gemini API, Supabase Auth | `api/lumi.js`, `src/services/lumiClient.js` |
| `RF-09` | `US-09` | `books`, `notes`, `edu_projects`, `posts` | `src/components/`, `src/services/db.js` |
| `RF-10` | `US-10` | Supabase Postgres + cache local | `src/core/store.js`, `src/services/db.js` |
