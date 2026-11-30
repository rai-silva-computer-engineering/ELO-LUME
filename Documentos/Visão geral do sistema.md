# Elo Lume — Plataforma Editorial e de Leitura

> **Idealização, Arquitetura e Desenvolvimento:** **Raí Silva**
>
> **Status:** Versão 2.0 (Aplicação Web Completa em Produção)

## Sobre o Projeto e Origem

A **Elo Lume** é uma plataforma digital criada para conectar autores e leitores em um ambiente estruturado, acessível e transparente.

A concepção deste sistema nasceu de uma necessidade prática do próprio criador, **Raí Silva**, durante o processo de escrita de seu livro *A Engenharia da Criação: Por que Deus não programou?*: encontrar um ambiente próprio onde fosse possível organizar capítulos e páginas de forma modular, manter rascunhos protegidos antes da publicação, armazenar versões em PDF com marcadores e oferecer aos leitores uma experiência de leitura limpa, sem distrações e com recursos reais de acessibilidade.

Durante esse processo, surgiu também a necessidade de ir além das plataformas convencionais de publicação e armazenamento de livros. A proposta era permitir que o autor tivesse liberdade para construir visualmente suas páginas, inserindo ilustrações, desenhos, imagens técnicas e representações tridimensionais (3D) diretamente no conteúdo da obra.

Diferentemente de sistemas que se limitam ao armazenamento de arquivos ou à apresentação de textos, a Elo Lume permite estruturar o conteúdo de um livro página por página, integrando elementos textuais e visuais dentro dos próprios capítulos.

Isso possibilita, por exemplo, que um autor de engenharia apresente desenhos técnicos, diagramas e modelos ilustrativos; que um autor de ciências utilize representações de estruturas moleculares, fenômenos físicos ou modelos tridimensionais; ou que um escritor insira ilustrações para complementar sua narrativa.

A proposta é proporcionar uma experiência na qual o leitor tenha a sensação de estar abrindo e lendo um livro propriamente dito, com textos e elementos visuais integrados à composição de cada página.

A partir dessa necessidade autoral, a plataforma foi arquitetada para escalar e atender **autores independentes**, **leitores**, **instituições de ensino** e **empresas**.

## Principais Recursos Implementados

### 1. Estúdio de Escrita e Gestão de Obras (Perfil Autor)

- **Pastas Individuais por Obra:** Cada livro funciona como um diretório estruturado contendo capa, metadados editoriais (título, subtítulo, área de conhecimento, editora/selo, ISBN e sinopse) e unidades de conteúdo.

- **Organização Modular de Capítulos e Páginas:** O autor pode estruturar sua obra em capítulos e desenvolver o conteúdo página por página, mantendo a organização e a independência de cada unidade.

- **Editor de Páginas com Elementos Visuais:** Possibilidade de inserir e integrar ilustrações, desenhos, imagens e representações tridimensionais (3D) diretamente nas páginas do livro, combinando conteúdo textual e visual em uma mesma composição.

- **Suporte a Conteúdo Técnico e Científico:** A estrutura permite a elaboração de livros que exigem representações visuais específicas, como desenhos de engenharia, diagramas, modelos científicos, estruturas e ilustrações técnicas, sem depender exclusivamente de arquivos externos ou de imagens inseridas em um PDF pronto.

- **Publicação Modular por Capítulos:** O autor escreve e organiza sua obra capítulo por capítulo, decidindo individualmente o status de cada unidade de conteúdo (**Rascunho Privado** ou **Publicado na Vitrine**).

- **Suporte Nativo a Livros em PDF:** Upload de obras prontas em `.pdf`, armazenadas localmente via `IndexedDB`, com cadastro de marcadores de página para navegação direta por capítulos.

- **Isolamento Estrito de Autoria:** Leitores não visualizam rascunhos nem painéis de edição; autores têm permissão de edição exclusivamente sobre as obras vinculadas ao seu identificador (`authorId`).

### 2. Vitrine Transparente e Catálogo Inteligente

- **Separação entre Destaque Promovido e Métricas Orgânicas:**
  - *Obras em Destaque (Espaço Promovido):* Área sinalizada de forma transparente para obras cujo destaque foi solicitado pelo autor.
  - *Rankings Orgânicos Reais:* Classificações de **Mais Acessados** (contabilizados na abertura da Ficha da Obra) e **Mais Lidos** (contabilizados ao iniciar efetivamente a leitura).

- **11 Áreas de Conhecimento:** *Direito*, *Medicina e saúde*, *Bem-estar*, *Negócios e gestão*, *Tecnologia*, *Ciências exatas*, *Artes e letras*, *Línguas*, *Engenharia*, *Teologia* e *Educação e outras áreas*.

- **Catálogo com Filtros Avançados:** Busca instantânea por título, autor ou ISBN, combinada com filtros por área de conhecimento e editora.

### 3. Experiência de Leitura (E-Reader Acessível)

- **Ficha da Obra:** Tela intermediária com sumário de capítulos publicados, tempo estimado de leitura, métricas reais e gerador automático de **citação bibliográfica no padrão ABNT**.

- **Leitura com Elementos Visuais Integrados:** Apresentação das páginas com textos, ilustrações e elementos gráficos incorporados à composição da obra, proporcionando uma experiência de leitura semelhante à de um livro impresso.

- **Leitura em Voz Alta:** Síntese de voz integrada via *Web Speech API* (`speechSynthesis`) em Português do Brasil para ouvir os capítulos diretamente na plataforma.

- **Legibilidade e Acessibilidade:**
  - 4 modos visuais de leitura: **Claro (Papel)**, **Sépia**, **Noturno** e **Alto Contraste**.
  - Ajuste de tamanho da fonte (`A-`, `A`, `A+`), alternância tipográfica (**Serifada** vs. **Sem Serifa**) e controle de espaçamento entre linhas (`1.5x` / `2.0x`).

- **Interatividade e Continuidade:** Salvamento automático do último capítulo lido (**Continuar Leitura**) e bloco de **Anotações Pessoais** por capítulo.

### 4. Gestão de Contas e Perfis

- **Perfis Diferenciados no Cadastro:** **Autor**, **Leitor** e **Leitor Jovem / Criança**.

- **Painel de Gerenciamento de Conta:** Troca rápida entre contas no dispositivo, avatar personalizável (ilustrações vetoriais, upload de imagem da galeria ou captura ao vivo pela webcam via *WebRTC*), controle de privacidade da foto, dados pessoais e endereços.
