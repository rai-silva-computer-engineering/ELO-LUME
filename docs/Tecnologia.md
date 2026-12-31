# Especificação de Engenharia de Software — Mundo Tecnologia (`/tecnologia`)

**Projeto:** Ecossistema EloLume — *"Onde o conhecimento ilumina ideias e conecta mundos"*  
**Módulo:** Mundo Tecnologia (`/tecnologia`)  
**Autor:** Raí da Cruz Silva (Engenharia da Computação — Universidade São Judas Tadeu)  
**Versão:** 1.0 (Especificação Inicial & Roadmap)  
**Data:** 30/12/2026  
**Status:** Aprovado para início de design visual e planejamento do Vagão 1 (MVP)

## 1. Visão do Produto e Problema Resolvido

O **Mundo Tecnologia** é o segundo pilar prático do Ecossistema EloLume. Enquanto o **Mundo Editorial** (`/editorial`) resolve a criação e publicação de livros técnicos e livres na nuvem, o **Mundo Tecnologia** resolve o maior gargalo atual no aprendizado e na prática de engenharia e programação:

1. **Código morto e abstrato:** repositórios tradicionais exibem dezenas de arquivos sem mostrar visualmente como as peças conversam entre si.
2. **Teoria desconectada da prática:** fórmulas, lógica e arquitetura ficam congeladas em PDFs e livros, longe de simuladores que o estudante possa tocar e testar.
3. **Cópia cega com IA:** estudantes copiam trechos gerados por IA sem compreender os primeiros princípios (por que cada bloco existe e o que quebra quando um parâmetro muda).
4. **Portfólio sem impacto real:** estudantes acumulam projetos fictícios que ninguém utiliza fora da sala de aula.

### Proposta de Valor
Unir em um único ambiente limpo e acessível:
- **Vitrine de Projetos & Arquitetura:** projetos reais publicados com propósito, arquitetura visual e código aberto.
- **Laboratório Interativo:** simuladores e experimentos práticos rodando direto no navegador.
- **Raio-X Vivo (com LumeAI):** leitura transparente da arquitetura do projeto, explicando cada bloco por primeiros princípios e conectando a prática às obras técnicas do Mundo Editorial.
- **Desafios do Mundo Real:** problemas concretos trazidos por escolas, universidades, projetos sociais e comunidade para gerar soluções reais e portfólio comprovado.

## 2. Estrutura de Telas e Experiência (UX)

Seguindo o padrão enxuto consolidado no Mundo Editorial (sem barras duplicadas, menu lateral retrátil `☰` e atalhos horizontais no topo), o Mundo Tecnologia nasce organizado em **2 telas principais**:

1. **Hub do Mundo Tecnologia (`/tecnologia`):** cabeçalho azul-gelo da assinatura visual do módulo + 3 abas horizontais diretas (**Projetos**, **Laboratório** e **Desafios Reais**) + botão **`+ Publicar Projeto`**.
2. **Tela de Raio-X Vivo (`/tecnologia?project=<id>&view=xray`):** visão dividida em 2 painéis — à esquerda, o mapa visual de blocos da arquitetura (ou simulador rodando); à direita, a **LumeAI** em modo tutora de primeiros princípios respondendo sobre o bloco selecionado e sugerindo leituras correlatas no Editorial.

## 3. Requisitos Funcionais (RF)

| ID | Requisito Funcional | Prioridade (MoSCoW) | Vagão |
| :--- | :--- | :--- | :--- |
| RF-01 | Exibir vitrine pública de projetos de tecnologia com filtro por área (Web, Sistemas, IA, Eletrônica/IoT, Algoritmos). | Must Have | Vagão 1 |
| RF-02 | Permitir que usuários autenticados publiquem um projeto com título, resumo, stack, link opcional do repositório e blocos de arquitetura. | Must Have | Vagão 1 |
| RF-03 | Disponibilizar o **Laboratório Interativo** com ao menos 2 simuladores rodando no navegador sem instalação (ex.: Portas Lógicas e Visualizador de Algoritmos). | Must Have | Vagão 1 |
| RF-04 | Abrir o modo **Raio-X Vivo** para qualquer projeto publicado, exibindo o diagrama de blocos e permitindo clicar em cada bloco. | Must Have | Vagão 1 |
| RF-05 | Integrar a **LumeAI** (`/api/lumi`) ao Raio-X Vivo para explicar o bloco clicado por primeiros princípios (*o que faz, por que existe e o que quebra se alterado*). | Must Have | Vagão 1 |
| RF-06 | Permitir listar e abrir **Desafios Reais** com descrição do problema, público beneficiado e critérios mínimos da solução. | Should Have | Vagão 1 |
| RF-07 | Permitir submeter soluções abertas para um Desafio Real e vinculá-las ao perfil público do autor (`/perfil`). | Should Have | Vagão 2 |
| RF-08 | Conectar blocos do Raio-X Vivo a capítulos ou obras publicadas na **Biblioteca Viva** (`/editorial`). | Could Have | Vagão 3 |
| RF-09 | Implementar revisão técnica por pares (comentários construtivos e validação comunitária) nas soluções dos Desafios Reais. | Could Have | Vagão 3 |
| RF-10 | Permitir que autores incorporem simuladores do Laboratório diretamente nas páginas técnicas do Estúdio do Autor. | Won't Have (por ora) | Futuro |

## 4. Requisitos Não Funcionais (RNF)

| ID | Categoria | Especificação |
| :--- | :--- | :--- |
| RNF-01 | Segurança & Acesso | Todas as tabelas no Supabase devem possuir Row Level Security (RLS) ativo; escrita/exclusão restrita ao autor autenticado (`auth.uid() = author_id`). |
| RNF-02 | Identidade Visual | Respeitar o Design System 90/10 em Modo Claro Editorial (`#F7F8FA`, `#FFFFFF`, `#E2E8F0`, `#0F172A`) com assinatura **azul-gelo** (`#F0F8FF`, borda `#BFDBFE`, destaque `#2563EB`). |
| RNF-03 | Desempenho | Carregamento inicial da vitrine abaixo de 2 segundos em conexão padrão; simuladores do Laboratório executados 100% no cliente (JavaScript/Canvas/SVG). |
| RNF-04 | Custo & Infraestrutura | Operar na camada gratuita/atual da stack EloLume (Vite + Vercel Serverless + Supabase + Gemini via `api/lumi.js`), sem dependência de servidores dedicados pagos. |
| RNF-05 | Responsividade | Layout fluido em notebooks (`1366×768` e `1920×1080`) e dispositivos móveis, sem barras horizontais sobrepostas nem cortes de rodapé. |
| RNF-06 | Privacidade (LGPD) | Nenhum dado pessoal sensível exposto em projetos públicos; uso de `DOMPurify` em qualquer renderização de Markdown ou descrição submetida por usuários. |

## 5. Histórias de Usuário (Método Ágil)

### US-01 — Estudante explorando um projeto pelo Raio-X Vivo
**Como** estudante de Engenharia da Computação, **quero** abrir um projeto no modo Raio-X Vivo e clicar nos blocos da sua arquitetura **para** entender visualmente como as partes se conectam sem me perder em dezenas de arquivos soltos.  
**Critérios de Aceitação:**
- O projeto exibe seus blocos principais em ordem lógica (ex.: Interface → API → Banco → Segurança).
- Ao clicar em um bloco, o painel lateral exibe explicação clara e permite fazer perguntas à LumeAI sobre aquele bloco específico.

### US-02 — Usuário testando teoria na prática no Laboratório
**Como** aprendiz de tecnologia, **quero** interagir com um simulador direto no navegador **para** ver a teoria reagir em tempo real quando altero entradas ou parâmetros.  
**Critérios de Aceitação:**
- O simulador abre em 1 clique sem exigir login obrigatório para visualização básica.
- Alterações nas entradas atualizam a saída imediatamente na tela.

### US-03 — Desenvolvedor publicando projeto com propósito
**Como** criador ou estudante, **quero** publicar meu projeto no Mundo Tecnologia com descrição estruturada e arquitetura em blocos **para** construir portfólio legível e ajudar outros estudantes.  
**Critérios de Aceitação:**
- O formulário valida campos obrigatórios e salva no Supabase vinculado ao usuário autenticado.
- O projeto passa a aparecer na aba **Projetos** e pode ser editado ou excluído apenas pelo seu criador.

### US-04 — Comunidade propondo um Desafio Real
**Como** representante de uma escola, grupo ou comunidade, **quero** registrar um problema real que precisa de uma solução simples de software **para** que estudantes construam soluções úteis fora da teoria.  
**Critérios de Aceitação:**
- Cada desafio exibe título, dor real, impacto esperado e status (`Aberto`, `Em desenvolvimento`, `Resolvido`).

## 6. Arquitetura Técnica Proposta

O Mundo Tecnologia reaproveita 100% da infraestrutura já ativa na EloLume:

| Camada | Componente / Arquivo | Responsabilidade |
| :--- | :--- | :--- |
| Interface (Frontend) | `src/worlds/mundo2.js` | Renderização do Hub (`/tecnologia`), abas Projetos / Laboratório / Desafios Reais e tela de Raio-X Vivo. |
| Simuladores (Cliente) | `src/worlds/techLabs.js` *(novo)* | Módulos leves e isolados de simuladores interativos (ex.: Portas Lógicas e Algoritmos). |
| Dados & Serviços | `src/services/db.js` | Funções CRUD para `tech_projects` e `tech_challenges` respeitando autenticação JWT e RLS. |
| Inteligência Artificial | `api/lumi.js` (Vercel) | Reutilização da rota serverless já em produção, adicionando contexto de sistema específico para o modo **Raio-X por Primeiros Princípios**. |
| Persistência | Supabase (PostgreSQL) | Armazenamento seguro dos projetos, blocos de arquitetura e desafios reais. |

## 7. Modelagem Conceitual de Dados (Supabase)

Esboço inicial das tabelas a serem criadas somente quando iniciar o desenvolvimento do Vagão 1:

1. **`public.tech_projects`**
   - `id` (uuid, PK), `author_id` (uuid, FK → `profiles.id`), `title` (text), `summary` (text), `area` (text), `stack` (text[]), `repo_url` (text, opcional), `demo_url` (text, opcional), `architecture_blocks` (jsonb — lista ordenada de blocos com nome, papel e explicação), `status` (`draft` | `published`), `created_at`, `updated_at`.
2. **`public.tech_challenges`**
   - `id` (uuid, PK), `author_id` (uuid, FK → `profiles.id`), `title` (text), `problem_statement` (text), `beneficiary` (text), `difficulty` (`iniciante` | `intermediario` | `avancado`), `status` (`open` | `in_progress` | `solved`), `created_at`.
3. **`public.tech_challenge_submissions`** *(Vagão 2)*
   - `id` (uuid, PK), `challenge_id` (uuid, FK), `project_id` (uuid, FK), `author_id` (uuid, FK), `notes` (text), `created_at`.

## 8. Roadmap Evolutivo — Estratégia por Vagões

A construção segue entrega incremental (princípio ágil), evitando tentar implementar todo o ecossistema de uma só vez.

### Vagão 1 — MVP Funcional (Primeira Entrega Real)
- [ ] Aprovar conceito visual das 2 telas (Hub `/tecnologia` + Tela do **Raio-X Vivo**).
- [ ] Criar tabelas `tech_projects` e `tech_challenges` com RLS no Supabase.
- [ ] Implementar `src/worlds/mundo2.js` com as 3 abas (**Projetos**, **Laboratório**, **Desafios Reais**) e modal `+ Publicar Projeto`.
- [ ] Publicar 2 simuladores iniciais no **Laboratório** (ex.: Simulador de Portas Lógicas + Visualizador de Ordenação/Algoritmos).
- [ ] Ativar o botão **Abrir Raio-X Vivo** conectado à `api/lumi.js` (LumeAI explicando cada bloco por primeiros princípios).
- [ ] Cadastrar o primeiro projeto vitrine real: **a própria arquitetura da EloLume** aberta no Raio-X Vivo.

### Vagão 2 — Validação no Mundo Real (Custo Zero)
- [ ] Cadastrar 3 projetos reais e 3 Desafios Reais iniciais.
- [ ] Compartilhar o link em produção (`elo-lume.vercel.app`) com 5 a 10 colegas de Engenharia da Computação.
- [ ] Coletar feedback qualitativo: onde clicaram primeiro, o que entenderam de imediato, o que ignoraram e o que travou.
- [ ] Ajustar fluxos com base no uso real antes de adicionar novas funcionalidades.

### Vagão 3 — Expansão e Conexão entre Mundos
- [ ] Ligar blocos do Raio-X Vivo diretamente a capítulos técnicos publicados na **Biblioteca Viva** (`/editorial`).
- [ ] Ativar submissões de soluções em **Desafios Reais** com exibição de impacto comprovado no `/perfil`.
- [ ] Abrir revisão técnica comunitária e novos simuladores no Laboratório conforme demanda validada.

## 9. Riscos, Mitigações e Métricas de Validação

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| Tentar construir muitos simuladores e recursos antes de validar. | Alto (atraso e desgaste) | Limitar o Vagão 1 a 2 simuladores simples + 1 fluxo completo de Raio-X Vivo. |
| Respostas genéricas da IA no Raio-X Vivo (efeito "copia e cola"). | Médio | Instruir o prompt de sistema da LumeAI a explicar sempre *papel do bloco, causa e efeito e o que quebra se removido*. |
| Baixa adesão inicial por falta de conteúdo na vitrine. | Médio | Iniciar com 3 projetos curados de alta qualidade (incluindo a própria EloLume) antes de abrir para testes externos. |

### Como saber se funcionou (Critérios de Sucesso do Vagão 2)
- Pelo menos 5 colegas testarem o Raio-X Vivo ou o Laboratório sem precisar de explicação presencial.
- Usuários clicarem em mais de 1 bloco do Raio-X e fazerem pelo menos 1 pergunta de aprofundamento para a LumeAI.
- Receber ao menos 1 pedido espontâneo de novo projeto, simulador ou desafio real.
