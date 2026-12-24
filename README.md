# BI Visão Empresarial

<p align="center">
  <img src="public/pwa-192x192.png" alt="Logo BI Visão Empresarial" width="84" height="84" />
</p>

<p align="center">
  <strong>Plataforma de Business Intelligence interativa, responsiva e instalável (PWA) diretamente no navegador.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.0.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.3.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Firebase-13.5.1-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Recharts-3.11.3-D97706?style=flat-square" alt="Recharts" />
  <img src="https://img.shields.io/badge/PWA-Instalável-0F172A?style=flat-square" alt="PWA" />
</p>

---

## Sumário

- [Proposta do aplicativo](#proposta-do-aplicativo)
- [Principais funcionalidades](#principais-funcionalidades)
  - [1. Autenticação, contas reais e modo demonstração](#1-autenticação-contas-reais-e-modo-demonstração)
  - [2. Relatório interativo (`ReportCanvas` + `RightInspector`)](#2-relatório-interativo-reportcanvas--rightinspector)
  - [3. Exploração de dados (`DataView`)](#3-exploração-de-dados-dataview)
  - [4. Modelagem relacional (`ModelView`)](#4-modelagem-relacional-modelview)
  - [5. Importação e exportação (`ImportModal` + `ExportModal`)](#5-importação-e-exportação-importmodal--exportmodal)
  - [6. Responsividade multi-dispositivo (Mobile, Tablet e Desktop)](#6-responsividade-multi-dispositivo-mobile-tablet-e-desktop)
  - [7. Aplicativo Web Progressivo (PWA)](#7-aplicativo-web-progressivo-pwa)
- [Arquitetura e métodos utilizados](#arquitetura-e-métodos-utilizados)
  - [Motor analítico em memória (`dataEngine.ts`)](#motor-analítico-em-memória-dataenginets)
  - [Segurança e regras do Firestore (`firestore.rules`)](#segurança-e-regras-do-firestore-firestorerules)
  - [Isolamento de workspaces e persistência](#isolamento-de-workspaces-e-persistência)
  - [Avaliação segura de fórmulas](#avaliação-segura-de-fórmulas)
  - [Tratamento de erros e resiliência](#tratamento-de-erros-e-resiliência)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como executar localmente](#como-executar-localmente)
- [Scripts disponíveis](#scripts-disponíveis)
- [Créditos e contato](#créditos-e-contato)

---

## Proposta do aplicativo

O **BI Visão Empresarial** é uma plataforma web de **Business Intelligence (BI)** inspirada no fluxo de trabalho do *Microsoft Power BI Desktop*, projetada para permitir que gestores, analistas e equipes transformem planilhas e bases tabulares em **painéis executivos interativos** sem precisar instalar softwares pesados.

A proposta central combina:
- **Produtividade analítica imediata**: criação de gráficos, cartões KPI, tabelas dinâmicas, segmentações de dados e colunas calculadas em tempo real.
- **Uso real com contas autenticadas**: cada usuário cria sua própria conta (e-mail/senha ou Google) e começa com um **espaço de trabalho em branco**, pronto para importar dados reais e montar seus relatórios.
- **Exploração guiada sem riscos**: uma conta de demonstração fixa permite testar toda a plataforma com dados fictícios realistas, **sem salvar alterações** ao sair.
- **Experiência mobile-first e instalável**: interface adaptada para celular, tablet e desktop, podendo ser instalada como aplicativo nativo (PWA) na tela inicial ou área de trabalho.

---

## Principais funcionalidades

### 1. Autenticação, contas reais e modo demonstração

- **Login com Google (`signInWithPopup`)**: autenticação rápida e segura com seleção de conta (`prompt: 'select_account'`).
- **Criação de conta real (`createUserWithEmailAndPassword`)**:
  - Cadastro por nome completo, e-mail e senha (sem seleção de perfil de acesso).
  - Indicador visual de **força da senha** em tempo real (`Simples`, `Média`, `Forte`).
  - Envio automático de **e-mail de verificação** (`sendEmailVerification`) e opção de reenvio no menu da conta.
- **Recuperação de senha (`sendPasswordResetEmail`)**: envio de link de redefinição diretamente pelo Firebase Authentication, com bloqueio explícito para o e-mail de demonstração.
- **Sincronização de perfil no Cloud Firestore**: perfis verificados são persistidos sob `/users/{uid}` com validação estrita de schema.
- **Conta de demonstração única e efêmera**:
  - **Perfil**: Gestor Executivo (`Marius Corvello`)
  - **E-mail**: `demo@visaoempresarial.com.br`
  - **Senha**: `Demo@123` (fixa — não permite alteração nem recuperação)
  - Qualquer alteração realizada durante a sessão demo existe **exclusivamente em memória** e é descartada ao sair da conta.
- **Mensagens de erro localizadas (`mapFirebaseAuthError`)**: tradução clara dos códigos de erro do Firebase Auth para português.

### 2. Relatório interativo (`ReportCanvas` + `RightInspector`)

- **9 tipos de visuais interativos** renderizados com Recharts e componentes nativos:
  | Tipo | Código | Finalidade |
  | --- | --- | --- |
  | Cartão KPI | `kpi` | Indicador consolidado com descritor de comparação |
  | Colunas agrupadas | `bar` | Comparação vertical entre categorias |
  | Barras horizontais | `horizontalBar` | Rankings e categorias com rótulos longos |
  | Linha | `line` | Evolução temporal e tendências |
  | Área | `area` | Tendência acumulada e volume ao longo do tempo |
  | Rosca | `donut` | Participação percentual proporcional |
  | Dispersão | `scatter` | Correlação entre duas métricas numéricas |
  | Tabela dinâmica | `table` | Listagem tabular detalhada com seleção de colunas |
  | Segmentação (filtro) | `slicer` | Filtro rápido em lista para fatiamento da página |
- **Filtragem cruzada global**: clicar em qualquer barra, fatia, ponto, linha ou item de filtro aplica o recorte automaticamente em todos os demais visuais da página. O painel exibe os filtros ativos com opção de remoção individual ou limpeza total.
- **Inspetor lateral (`RightInspector`)**:
  - **Visualizações**: troca o tipo do visual, adiciona novos componentes, ajusta título, subtítulo, eixo X, valor Y, valor secundário Y2, agregação (`Soma`, `Média`, `Contagem`, `Distintos`, `Mínimo`, `Máximo`), formatação (`Auto`, `Moeda R$`, `Número`, `Compacto`, `Percentual`), ordenação, limite **Top N**, largura em grade (`3` a `12` colunas), altura (`sm`, `md`, `lg`), cor da série e exibição de rótulos.
  - **Dados**: árvore pesquisável de tabelas e campos para vinculação rápida ao visual selecionado.
- **Gestão de páginas e layout**: criação, renomeação (clique duplo) e exclusão de páginas; reordenação, duplicação e remoção de visuais; título do relatório editável diretamente no cabeçalho.
- **Estado vazio orientado à ação**: contas reais novas exibem uma tela limpa com atalho direto para **Obter dados** ou **Novo visual**.

### 3. Exploração de dados (`DataView`)

- Grade tabular de alta densidade com **busca global**, **ordenação por coluna** e badges de tipo (`Texto`, `Número`, `Moeda`, `Percentual`, `Data`).
- **Estatísticas rápidas por coluna**: contagem de preenchidos, valores distintos e, para métricas numéricas, soma, média, mínimo e máximo.
- **Colunas calculadas**: criação de campos derivados por meio de fórmulas aritméticas seguras referenciando colunas entre colchetes (ex.: `[Receita] / [Quantidade]`).
- **Exportação direta em CSV** da tabela selecionada (UTF-8 com BOM e separador `;`, compatível com Excel).
- Seletor horizontal de tabelas em telas menores para leitura confortável no celular e tablet.

### 4. Modelagem relacional (`ModelView`)

- Diagrama visual em **esquema estrela** com cartões de tabela arrastáveis.
- Conectores SVG representando relacionamentos e cardinalidades (`1:*`, `*:1`, `1:1`), com destaque para colunas-chave e controle de toque restrito ao cabeçalho (`touch-none`) para não travar a rolagem da página em dispositivos móveis.
- Painel de propriedades (lateral em desktop, empilhado abaixo do canvas em mobile/tablet) para ativar, desativar ou remover relacionamentos.

### 5. Importação e exportação (`ImportModal` + `ExportModal`)

- **Importação de arquivos CSV, TSV ou JSON** e **colagem direta de planilhas** (Excel / Google Planilhas):
  - Detecção automática de delimitador (`\t`, `;` ou `,`) com suporte a campos entre aspas e aspas escapadas.
  - Inferência automática de tipos (`text`, `number`, `currency`, `percent`, `date`), reconhecendo formatos brasileiros (`1.234,56`, `R$`, `%` e datas `DD/MM/AAAA`).
  - Prévia dos dados antes de confirmar e **geração automática de relatório inicial** (KPIs, gráfico de barras, rosca e tabela).
- **Modelos prontos exclusivos da conta demo**:
  - *Desempenho Comercial — Brasil 2026*: 4 tabelas (`Fato_Vendas`, `Dim_Produtos`, `Dim_Clientes`, `Dim_Calendario`) com 2 páginas de relatório.
  - *Métricas SaaS & Recorrência 2026*: 3 tabelas (`Fato_Assinaturas`, `Dim_Planos`, `Dim_Calendario`).
  - Para contas reais, o modal abre diretamente na aba de importação para manter o ambiente limpo e focado nos dados do usuário.
- **Exportação**:
  - Dados atualmente filtrados em **CSV** (`;`, UTF-8 com BOM).
  - Projeto completo em **JSON** (tabelas, relacionamentos, páginas e configurações dos visuais).
  - Ação de limpeza: *"Limpar espaço de trabalho (começar em branco)"* para contas reais ou *"Restaurar modelo de demonstração inicial"* na conta demo.

### 6. Responsividade multi-dispositivo (Mobile, Tablet e Desktop)

- **Rolagem natural por toque**: remoção de travamentos de `overflow` em telas menores (`min-h-dvh lg:h-dvh`) e `touch-action: manipulation` nos controles interativos.
- **Cabeçalho adaptativo sem sobreposição**:
  - Em **desktop (`lg:`+)**: barra superior única com título editável, ações rápidas, atalho de instalação e menu da conta.
  - Em **tablet e mobile (`< lg`)**: título deslocado para uma faixa secundária dedicada logo abaixo do cabeçalho, evitando colisões entre o nome do relatório e botões de ação como **Obter dados** e **Novo visual**.
- **Navegação contextual**:
  - Rail lateral com largura confortável em `md:`+ (`w-[72px]`).
  - Barra inferior fixa (`bottom nav`) com `safe-area-inset-bottom` em smartphones (`< md`).
- **Inspetor em gaveta deslizante (drawer)**: abaixo de `lg`, os painéis **Visualizações** e **Dados** abrem em modal deslizante com abas, preservando toda a largura útil do canvas de gráficos.

### 7. Aplicativo Web Progressivo (PWA)

- Configurado com **`vite-plugin-pwa`** (`registerType: 'autoUpdate'`), manifesto completo (`manifest.webmanifest`) e Service Worker gerado via **Workbox**.
- **Ícones multiplataforma**: `pwa-192x192.png` (`any`), `pwa-512x512.png` (`any`), `pwa-maskable-512x512.png` (`maskable` com margem de segurança de 16%), `apple-touch-icon.png` (180×180) e `icon.svg`.
- **Atalho "Instalar app" integrado**:
  - Na barra superior em telas largas (`xl:`+) quando o navegador disponibiliza `beforeinstallprompt`.
  - No **menu da conta** em todos os dispositivos (celular, tablet e desktop).
  - No **rodapé da tela de login**, permitindo instalar antes mesmo de entrar.
- **Detecção inteligente**:
  - Oculta o botão automaticamente quando o app já está rodando em modo `standalone`.
  - Em **iOS/Safari** ou navegadores sem prompt automático (ex.: visualização incorporada), abre um modal com **portal** (`createPortal`) contendo instruções passo a passo em português.
- **Cache estratégico**: pré-cache dos assets essenciais da aplicação (ignorando imagens de referência em `assets/aistudio/**`) e cache `CacheFirst` para Google Fonts.

---

## Arquitetura e métodos utilizados

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         Camada de Interface                          │
│   AuthScreen │ App Shell │ ReportCanvas │ DataView │ ModelView      │
│              │ RightInspector │ Modais │ PWAInstallButton           │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
        ┌───────────────────────┴───────────────────────┐
        ▼                                               ▼
┌──────────────────────────────┐        ┌──────────────────────────────┐
│     Motor Analítico Local    │        │    Firebase Auth & Cloud     │
│        (dataEngine.ts)       │        │          Firestore           │
│ • buildJoinedDataset         │        │ • Google & Email/Password    │
│ • applyCrossFilters          │        │ • Email Verification & Reset │
│ • groupAndAggregate          │        │ • /users/{uid} owner-only    │
│ • evaluateFormulaOnRow       │        │ • firestore.rules + blueprint│
│ • parseDelimitedText / JSON  │        │ • syncUserProfile            │
└──────────────────────────────┘        └──────────────────────────────┘
```

### Motor analítico em memória (`dataEngine.ts`)

- **Junção em esquema estrela (`buildJoinedDataset`)**: constrói índices `Map<string, DataRow>` em memória para cada relacionamento ativo entre a tabela fato principal e suas dimensões, realizando `lookup` em tempo constante `O(1)` por linha e expondo um dataset unificado para os visuais.
- **Filtragem cruzada com exclusão própria (`applyCrossFilters`)**: cada visual pode ignorar o filtro originado por ele mesmo (`excludeVisualId`), permitindo **seleção múltipla** e destaque visual comparativo entre categorias selecionadas e não selecionadas, enquanto KPIs e tabelas refletem o conjunto completo de filtros ativos.
- **Agrupamento e agregação (`groupAndAggregate`, `aggregateValues`)**: suporta `sum`, `avg`, `count`, `min`, `max` e `distinct`, ordenação natural cronológica para meses em português (`Jan`–`Dez`), ordenação alfabética `pt-BR` e corte **Top N**.
- **Formatação regionalizada (`formatMetric`, `formatCellValue`)**: formatação automática para `BRL` (`R$`), percentuais, notação compacta (`mil` / `mi`), datas brasileiras (`DD/MM/AAAA`) e alinhamento numérico `tabular-nums`.
- **Parsers tolerantes (`parseDelimitedText`, `parseJsonToTable`)**: lidam com diferentes delimitadores, aspas escapadas, cabeçalhos duplicados, conversão numérica `pt-BR`/`en-US` e datas brasileiras.
- **Dados de demonstração determinísticos**: os datasets de exemplo utilizam gerador pseudoaleatório com semente fixa (`createSeededRandom`), garantindo resultados reproduzíveis.

### Segurança e regras do Firestore (`firestore.rules`)

O banco de dados adota **negação padrão global** (`allow read, write: if false;`) e libera exclusivamente o documento do próprio usuário em `/users/{userId}`, sincronizado com o schema em `firebase-blueprint.json`:

- `get`: permitido apenas ao usuário autenticado dono do documento (`request.auth.uid == userId`).
- `list`: **desabilitado** (`if false`) para impedir enumeração de e-mails e PII.
- `create`: exige UID válido, e-mail verificado (`email_verified == true`), correspondência estrita de campos (`hasAll` / `hasOnly`), validação por regex, `provider` restrito a `['google.com', 'password']` e carimbos `createdAt`/`updatedAt == request.time`.
- `update`: mantém `uid`, `email`, `provider` e `createdAt` imutáveis, aceitando atualização apenas de `displayName`, `photoURL` e `updatedAt`.
- `delete`: restrito ao proprietário.

As regras são auditadas estaticamente via ESLint com `@firebase/eslint-plugin-security-rules`.

### Isolamento de workspaces e persistência

- **Contas reais**: iniciam sempre com `createBlankWorkspace()` (sem tabelas, gráficos ou dados fictícios) e têm o progresso salvo de forma isolada no `localStorage` sob a chave:
  ```text
  bi_visao_empresarial_workspace_user_${userId}_v1
  ```
- **Conta de demonstração**: sempre carrega `createRetailWorkspace()` em memória, **nunca grava alterações** e remove proativamente chaves legadas (`bi_visao_empresarial_workspace_demo_v1`, `bi_visao_empresarial_workspace_v1`, `vertice_bi_workspace_v1`) na inicialização e no logout.
- **Autenticação demo com hash**: a credencial fixa da conta demo utiliza salt aleatório (`crypto.getRandomValues`) e hash **SHA-256** via Web Crypto API em `src/utils/authDemo.ts`, sem expor contas antigas removidas (`Analista de BI` e `Visualizador`).

### Avaliação segura de fórmulas

A função `evaluateFormulaOnRow` implementa um **parser descendente recursivo** próprio para expressões aritméticas (`+`, `-`, `*`, `/`, parênteses e tokens `[Nome_Coluna]`), protegendo contra divisão por zero e **evitando completamente** o uso inseguro de `eval` ou `new Function`.

### Tratamento de erros e resiliência

- `ErrorBoundary` na raiz (`src/main.tsx`) captura falhas inesperadas de renderização e oferece tela limpa de recuperação.
- `handleFirestoreError` registra metadados estruturados de operação/autenticação em falhas do Firestore sem expor dados sensíveis ao usuário final.
- `testConnection` verifica conectividade inicial com o Firestore de forma silenciosa.

---

## Tecnologias utilizadas

| Tecnologia | Versão | Função |
| --- | --- | --- |
| **React** | `^19.0.1` | Interface modular baseada em componentes funcionais e hooks |
| **TypeScript** | `^7.0.2` | Tipagem estática rigorosa de dados, visuais, autenticação e modelo |
| **Vite** | `^8.3.0` | Bundler moderno e servidor de desenvolvimento |
| **Tailwind CSS** | `^4.3.3` | Estilização utilitária (`@tailwindcss/vite`) |
| **Recharts** | `^3.11.3` | Renderização de gráficos interativos em SVG |
| **Lucide React** | `^0.546.0` | Biblioteca de ícones consistentes |
| **Firebase** | `^13.5.1` | Autenticação (Google + E-mail/Senha) e Cloud Firestore |
| **vite-plugin-pwa** | `^2.0.0` | Geração de manifesto Web App e Service Worker (Workbox) |
| **ESLint + Security Rules Plugin** | `^10.17.0` / `^0.0.2` | Verificação estática das regras `firestore.rules` |

**Tipografia** (Google Fonts em `index.html`):
- `Plus Jakarta Sans` — títulos, cabeçalhos e navegação
- `DM Sans` — corpo de texto e controles
- `JetBrains Mono` — valores numéricos (`tabular-nums`), eixos, códigos e fórmulas

---

## Estrutura do projeto

```text
.
├── index.html                        # Entrada HTML (pt-BR), metas PWA/iOS e fontes
├── package.json                      # Dependências e scripts npm
├── tsconfig.json                     # Configuração TypeScript (inclui vite-plugin-pwa/client)
├── vite.config.ts                    # Configuração Vite, Tailwind e VitePWA/Workbox
├── eslint.config.mjs                 # ESLint com plugin de segurança do Firestore
├── firebase-blueprint.json           # Schema formal das entidades do Firestore
├── firestore.rules                   # Regras de segurança owner-only com default-deny
├── security_spec.md                  # Especificação de segurança da aplicação
├── metadata.json                     # Metadados do projeto
├── public/
│   ├── icon.svg                      # Ícone vetorial da marca
│   ├── pwa-192x192.png               # Ícone PWA 192×192 (purpose: any)
│   ├── pwa-512x512.png               # Ícone PWA 512×512 (purpose: any)
│   ├── pwa-maskable-512x512.png      # Ícone PWA 512×512 (purpose: maskable)
│   ├── apple-touch-icon.png          # Ícone iOS Safari 180×180
│   └── favicon.ico                   # Favicon tradicional
└── src/
    ├── main.tsx                      # Bootstrap do React envolvido por ErrorBoundary
    ├── index.css                     # Tema Tailwind v4, scrollbars e ajustes mobile/touch
    ├── firebase.ts                   # Inicialização Firebase, syncUserProfile e mapeamento de erros
    ├── App.tsx                       # Shell principal, sessão, isolamento de workspace e navegação
    ├── hooks/
    │   └── usePWAInstall.ts          # Hook para beforeinstallprompt, modo standalone e iOS
    ├── types/
    │   ├── auth.ts                   # Tipos de sessão, provedores e conta demo
    │   └── bi.ts                     # Tipos de tabelas, relacionamentos, visuais e workspace
    ├── data/
    │   ├── emptyWorkspace.ts         # Workspace em branco para novas contas reais
    │   └── sampleDatasets.ts         # Datasets determinísticos (Varejo Brasil e SaaS)
    ├── utils/
    │   ├── authDemo.ts               # Credencial demo única com salt + SHA-256
    │   └── dataEngine.ts             # Join estrela, filtros, agregações, parsers, fórmulas e export
    └── components/
        ├── AuthScreen.tsx            # Tela de login, criação de conta, Google e recuperação
        ├── ReportCanvas.tsx          # Grade responsiva do relatório, filtros ativos e páginas
        ├── VisualRenderer.tsx        # Renderizador dos 9 tipos de visuais (Recharts + tabela/filtro)
        ├── RightInspector.tsx        # Painéis Visualizações e Dados (lateral / drawer mobile)
        ├── DataView.tsx              # Grade tabular, busca, estatísticas e colunas calculadas
        ├── ModelView.tsx             # Diagrama esquema estrela arrastável em SVG
        ├── ImportModal.tsx           # Importação CSV/TSV/JSON, colagem e modelos (demo)
        ├── ExportModal.tsx           # Exportação CSV/JSON e limpeza/restauração do workspace
        ├── PWAInstallButton.tsx      # Botão e modal com portal para instalação do app
        └── ErrorBoundary.tsx         # Barreira de erro global com recuperação
```

---

## Como executar localmente

### Pré-requisitos

- **Node.js** (versão LTS recomendada)
- **npm** (ou gerenciador compatível)
- Projeto **Firebase** configurado caso deseje usar autenticação Google / E-mail em ambiente próprio (arquivo `firebase-applet-config.json` na raiz e provedores ativados em *Authentication → Sign-in method*).

### Passo a passo

1. Clone o repositório e acesse a pasta do projeto:
   ```bash
   git clone <url-do-repositorio>
   cd <pasta-do-projeto>
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
   A aplicação estará disponível em `http://localhost:3000`.

4. Para testar a instalação **PWA** completa, gere o build e sirva localmente (ou acesse a URL HTTPS publicada em uma nova aba):
   ```bash
   npm run build
   npm run preview
   ```

---

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite na porta `3000` (`--host=0.0.0.0`) |
| `npm run build` | Gera o build de produção em `dist/`, incluindo `manifest.webmanifest` e Service Worker |
| `npm run preview` | Pré-visualiza o build de produção localmente |
| `npm run lint` | Executa a checagem de tipos TypeScript (`tsc --noEmit`) |
| `npm run clean` | Remove os diretórios/arquivos de build (`dist`, `server.js`) |
| `npx eslint firestore.rules` | Audita as regras de segurança do Cloud Firestore |

---

## Créditos e contato

Desenvolvido por **// F3LIPY //**  
Contato: `F3LIPY@PROTON.ME`
