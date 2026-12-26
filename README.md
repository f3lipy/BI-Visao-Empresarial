# Suíte BI Visão — Empresarial, Jurídica e Contábil

<p align="center">
  <img src="public/pwa-192x192.png" alt="Logo BI Visão" width="84" height="84" />
</p>

<p align="center">
  <strong>Plataforma unificada de Business Intelligence com três sistemas integrados (Empresarial, Jurídico e Contábil), assistente de IA com Gemini e checkout Stripe, responsiva e instalável (PWA).</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.0.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.3.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Express-4.21.2-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Firebase-13.5.1-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Gemini_AI-%40google%2Fgenai-4285F4?style=flat-square&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Stripe-Checkout-635BFF?style=flat-square&logo=stripe&logoColor=white" alt="Stripe" />
  <img src="https://img.shields.io/badge/PWA-Instalável-0F172A?style=flat-square" alt="PWA" />
  <img src="https://img.shields.io/badge/Licença-Proprietária-B45309?style=flat-square" alt="Licença Proprietária" />
</p>

---

## Sumário

- [Proposta do aplicativo](#proposta-do-aplicativo)
- [Navegação unificada e telas de entrada](#navegação-unificada-e-telas-de-entrada)
- [Módulos da suíte](#módulos-da-suíte)
  - [1. BI Visão Empresarial (`#/`)](#1-bi-visão-empresarial-)
  - [2. BI Visão Jurídica (`#/juridico`)](#2-bi-visão-jurídica-juridico)
  - [3. BI Visão Contábil (`#/contabil`)](#3-bi-visão-contábil-contabil)
- [Recursos transversais](#recursos-transversais)
  - [4. Autenticação, contas reais e modo demonstração](#4-autenticação-contas-reais-e-modo-demonstração)
  - [5. Assistente Visão (Gemini) — Suporte, Análise Pro e Licença Prioritária](#5-assistente-visão-gemini--suporte-análise-pro-e-licença-prioritária)
  - [6. Pagamentos online com Stripe Checkout](#6-pagamentos-online-com-stripe-checkout)
  - [7. Responsividade multi-dispositivo e PWA](#7-responsividade-multi-dispositivo-e-pwa)
- [Arquitetura e métodos utilizados](#arquitetura-e-métodos-utilizados)
  - [Servidor Express + Vite e integração Gemini](#servidor-express--vite-e-integração-gemini)
  - [Motor analítico em memória (`dataEngine.ts`)](#motor-analítico-em-memória-dataenginets)
  - [Segurança e regras do Firestore (`firestore.rules`)](#segurança-e-regras-do-firestore-firestorerules)
  - [Isolamento de workspaces e persistência](#isolamento-de-workspaces-e-persistência)
  - [Avaliação segura de fórmulas e resiliência](#avaliação-segura-de-fórmulas-e-resiliência)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como executar localmente](#como-executar-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts disponíveis](#scripts-disponíveis)
- [Licença](#licença)
- [Créditos e contato](#créditos-e-contato)

---

## Proposta do aplicativo

A **Suíte BI Visão** reúne três sistemas completos de gestão e inteligência analítica dentro do **mesmo endereço e da mesma sessão de usuário**:

- **BI Visão Empresarial (`#/`)**: plataforma de Business Intelligence inspirada no fluxo de trabalho do *Power BI Desktop* para importação de planilhas, modelagem em esquema estrela, filtragem cruzada e criação de painéis executivos.
- **BI Visão Jurídica (`#/juridico`)**: ambiente voltado a advogados e escritórios de advocacia, com controle de processos (CNJ), agenda de audiências, calculadora automática de prazos e gestão de clientes.
- **BI Visão Contábil (`#/contabil`)**: ambiente dedicado a contadores e escritórios contábeis, com painel de obrigações acessórias, simulador tributário rápido, checklist de fechamento mensal em 6 etapas e controle de honorários por regime.

A plataforma combina produtividade imediata no navegador, isolamento estrito entre usuários reais e modo demonstração efêmero, suporte assistido por inteligência artificial (Gemini), monetização server-side via Stripe Checkout e instalação multiplataforma como **PWA**.

---

## Navegação unificada e telas de entrada

Todos os sistemas operam sob o mesmo domínio utilizando roteamento por hash (`#/`, `#/juridico` e `#/contabil`), sem redirecionamentos externos:

- **Telas de entrada dedicadas (`AuthScreen` com variantes)**:
  - **BI Visão Empresarial** (`#0F172A` + âmbar): destaque para painéis executivos, gráficos de tendência e modelagem relacional.
  - **BI Visão Jurídica** (`#1f242e` + âmbar): identidade própria com ilustração de cronograma de prazos e processos.
  - **BI Visão Contábil** (`#132322` + esmeralda): identidade própria com ilustração de fechamento mensal e composição por regime tributário.
- **Botões de acesso rápido no rodapé**:
  - **Canto inferior esquerdo**: acesso ao **BI Visão Jurídica** (ou retorno ao **BI Visão Empresarial** quando já estiver em outro módulo).
  - **Centro do rodapé**: assinatura institucional `Desenvolvido por // F3LIPY // Contato: F3LIPY@PROTON.ME`.
  - **Canto inferior direito**: acesso ao **BI Visão Contábil** (ou alternância para o **BI Visão Jurídica** a partir do módulo contábil), enquanto o botão **Instalar app** fica posicionado no **canto superior direito**.
- **Alternância contínua pós-login**: dentro de qualquer módulo, os atalhos no rail lateral, cabeçalho, barra inferior (desktop e mobile) permitem navegar entre **Empresarial**, **Jurídica** e **Contábil** mantendo a mesma sessão autenticada e o histórico do assistente.

---

## Módulos da suíte

### 1. BI Visão Empresarial (`#/`)

#### Relatório interativo (`ReportCanvas` + `RightInspector`)
- **9 tipos de visuais interativos** com Recharts e componentes nativos:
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
- **Filtragem cruzada global**: clicar em barras, fatias, pontos, linhas ou itens de filtro recorta automaticamente os demais visuais da página, exibindo badges removíveis no cabeçalho do relatório.
- **Inspetor lateral (`RightInspector`)**: troca o tipo do visual, ajusta eixo X, valores Y/Y2, agregação (`Soma`, `Média`, `Contagem`, `Distintos`, `Mínimo`, `Máximo`), formatação (`Auto`, `Moeda R$`, `Número`, `Compacto`, `Percentual`), ordenação, **Top N**, largura (`3`–`12` colunas), altura (`sm`, `md`, `lg`), cor e rótulos de dados.
- **Gestão de páginas**: criação, renomeação (clique duplo) e exclusão de páginas, além de edição direta do título do relatório.

#### Exploração de dados (`DataView`) e Modelagem (`ModelView`)
- **Grade tabular** com busca global, ordenação por coluna, estatísticas rápidas (preenchidos, distintos, soma, média, mínimo, máximo) e criação de **colunas calculadas** via fórmulas seguras entre colchetes (ex.: `[Receita] / [Quantidade]`).
- **Diagrama em esquema estrela** com cartões de tabela arrastáveis (`touch-none` no cabeçalho para preservar a rolagem por toque no mobile) e conectores SVG de cardinalidade (`1:*`, `*:1`, `1:1`).

#### Importação e exportação (`ImportModal` + `ExportModal`)
- Importação de arquivos **CSV, TSV ou JSON** e colagem direta de planilhas (Excel / Google Planilhas) com detecção automática de delimitador, suporte a números e datas no padrão brasileiro (`1.234,56`, `R$`, `%`, `DD/MM/AAAA`) e **geração automática de relatório inicial**.
- **Modelos prontos exclusivos da conta de demonstração**: *Desempenho Comercial — Brasil 2026* e *Métricas SaaS & Recorrência 2026*.
- Exportação dos dados filtrados em **CSV** (`;`, UTF-8 com BOM), projeto completo em **JSON** e opção de limpar/restaurar o espaço de trabalho.

---

### 2. BI Visão Jurídica (`#/juridico`)

Interface em **grafite-marinho (`#1f242e`) + âmbar (`#D97706`)** estruturada em 6 módulos especializados:

- **Visão geral (`JuridicoOverview`)**: indicadores de processos ativos, prazos urgentes/vencidos, audiências próximas, valor consolidado em causa e distribuição por área do Direito e status.
- **Agenda (`JuridicoAgenda`)**: calendário mensal interativo com marcação de audiências, reuniões e compromissos por dia, com criação, filtragem e mudança rápida de status.
- **Prazos (`JuridicoDeadlines`)**: gestão de prazos processuais por prioridade e vencimento, integrada a uma **calculadora automática de prazos** em **dias úteis** (excluindo fins de semana) ou **dias corridos**.
- **Processos (`JuridicoCases`)**: cadastro com número padrão **CNJ**, área de atuação, tribunal/vara, valor da causa, status e **linha do tempo de andamentos** por processo.
- **Clientes (`JuridicoClients`)**: cadastro completo de clientes **Pessoa Física (PF)** e **Pessoa Jurídica (PJ)** com vínculo direto à carteira de processos.
- **Escritório (`JuridicoProfile`)**: dados do escritório e registro **OAB**, resumo de carteira e **exportação direta em CSV/JSON**.

---

### 3. BI Visão Contábil (`#/contabil`)

Interface em **verde-floresta (`#132322`) + esmeralda/teal (`#0F766E`)** organizada em 6 módulos operacionais para escritórios de contabilidade:

- **Visão geral (`ContabilOverview`)**: resumo executivo de honorários recorrentes por regime tributário, resultado financeiro, distribuição de obrigações por esfera e status dos fechamentos mensais.
- **Obrigações e Simulador Tributário (`ContabilObligations`)**: controle de entregas fiscais por esfera (*Federal*, *Estadual*, *Municipal*, *Trabalhista*, *Societária*) e competência, acompanhado de um **simulador tributário rápido** para **Simples Nacional (Anexos I, III e V)**, **Lucro Presumido (Comércio e Serviços)** e **MEI**.
- **Fechamento mensal (`ContabilClosing`)**: acompanhamento por competência com **checklist de 6 etapas por empresa** (conciliação bancária, apuração fiscal, folha/encargos, balancete, entrega de guias e envio ao cliente).
- **Financeiro (`ContabilCashflow`)**: fluxo de receitas de honorários e despesas operacionais do escritório com lançamentos, categorias e saldo consolidado.
- **Empresas (`ContabilClients`)**: carteira de clientes com razão social, CNPJ, regime tributário e honorário mensal.
- **Escritório (`ContabilProfile`)**: dados cadastrais do escritório, registro **CRC**, status da carteira e **exportação em CSV/JSON**.

---

## Recursos transversais

### 4. Autenticação, contas reais e modo demonstração

- **Login com Google (`signInWithPopup`)** e **E-mail/Senha** via Firebase Authentication, com indicador de força de senha, envio de e-mail de verificação e recuperação de senha.
- **Sincronização de perfil no Cloud Firestore** (`/users/{uid}`) para contas verificadas.
- **Contas reais iniciam sempre em branco**: nenhum dado fictício é pré-carregado ao criar ou acessar uma conta real em nenhum dos três módulos.
- **Conta de demonstração única e estritamente efêmera**:
  - **Perfil**: Gestor Executivo (`Marius Corvello`)
  - **E-mail**: `demo@visaoempresarial.com.br` · **Senha**: `Demo@123` (fixa)
  - Qualquer edição durante o uso da conta demo existe apenas em memória e nunca é persistida ao sair.

### 5. Assistente Visão (Gemini) — Suporte, Análise Pro e Licença Prioritária

Chatbot flutuante (`AssistantWidget`) disponível em toda a plataforma (incluindo telas de entrada e os três módulos), mantendo o histórico da conversa ao alternar entre sistemas:

- **Aba `Suporte`**: assistência guiada baseada no conhecimento completo dos módulos (importação, filtragem cruzada, prazos, simulador tributário, fechamento mensal, exportação e PWA), **sem enviar dados privados do usuário**.
- **Aba `Análise Pro` (modo pago controlado no servidor)**: gera resumos executivos, diagnósticos e alertas acionáveis sobre um resumo compacto e seguro dos dados atualmente carregados no módulo ativo (`assistantContext.ts`).
- **Modos de liberação validados exclusivamente no servidor**:
  1. **Pagamento online via Stripe Checkout** (`paid`);
  2. **Código de acesso Pro** validado em tempo constante (`PRO_ACCESS_CODE`);
  3. **Lista de e-mails autorizados** (`PRO_ALLOWED_EMAILS`);
  4. **Licença Prioritária**: reconhecimento automático no servidor para o titular da conta verificada e lista configurável (`PRO_PRIORITY_EMAILS`), oferecendo limite ampliado de requisições (`60 req/min`), nível de raciocínio aprofundado no Gemini (`medium`) e identificação **Licença Prioritária** no cabeçalho do assistente.

### 6. Pagamentos online com Stripe Checkout

Integração completa server-side utilizando o SDK oficial `stripe`:

- **`POST /api/payments/create-checkout-session`**: cria sessões de pagamento em `pt-BR` no **Stripe Checkout** (aceitando cartão, Pix e carteiras habilitadas na conta Stripe), com suporte automático a **pagamento avulso (BRL)** ou **assinatura recorrente** quando `STRIPE_PRO_PRICE_ID` aponta para um preço recorrente.
- **`GET /api/payments/verify-session`**: valida diretamente na API do Stripe o `payment_status === 'paid'` e a titularidade da sessão antes de emitir o token Pro assinado com HMAC-SHA256.
- **`POST /api/payments/webhook`**: endpoint com leitura de corpo bruto (`express.raw`) antes do parser JSON para validar a assinatura `stripe-signature`, liberando acessos assíncronos (como Pix) e revogando automaticamente acessos em casos de reembolso (`charge.refunded`) ou cancelamento (`customer.subscription.deleted`).

### 7. Responsividade multi-dispositivo e PWA

- **Layout adaptativo**: rail lateral em `md:`+, barra inferior fixa (`grid-cols-6`) em smartphones com `safe-area-inset-bottom`, gavetas deslizantes para inspetores e ajuste automático do botão flutuante do assistente acima das barras inferiores e rodapés.
- **PWA completo (`vite-plugin-pwa` + Workbox)**: manifesto Web App, ícones `any` / `maskable` / `apple-touch-icon`, detecção de modo `standalone`, instruções para iOS/Safari e pré-cache estratégico.

---

## Arquitetura e métodos utilizados

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                        Camada de Interface (React 19 SPA)                   │
│  AuthScreen (3 variantes) │ BI Empresarial │ BI Jurídica │ BI Contábil      │
│  AssistantWidget │ Modais (Import/Export) │ PWAInstallButton                │
└──────────────────────────┬──────────────────────────────┬───────────────────┘
                           │                              │
            ┌──────────────▼──────────────┐ ┌─────────────▼──────────────┐
            │   Servidor Express (server) │ │  Firebase Auth & Cloud     │
            │ • Gemini Interactions API   │ │  Firestore                 │
            │ • Stripe Checkout + Webhook │ │ • Google & Email/Password  │
            │ • HMAC Tokens + Rate Limit  │ │ • /users/{uid} owner-only  │
            │ • Vite Middleware (dev)     │ │ • firestore.rules + Schema │
            └─────────────────────────────┘ └────────────────────────────┘
```

### Servidor Express + Vite e integração Gemini

- Em desenvolvimento, `server.ts` executa Express com `vite.middlewares` na porta `3000` (integrando o WebSocket de HMR ao servidor HTTP compartilhado ou silenciando chamadas de transporte quando `DISABLE_HMR=true`).
- Em produção, serve os arquivos estáticos compilados em `dist/` com fallback SPA.
- As chamadas ao modelo Gemini utilizam a API **Interactions** do `@google/genai` (`ai.interactions.create` com `store: false`), mantendo a chave `GEMINI_API_KEY` estritamente no servidor, com rate limiting em memória e sanitização de histórico e contexto.

### Motor analítico em memória (`dataEngine.ts`)

- **Junção em esquema estrela (`buildJoinedDataset`)**: constrói índices `Map<string, DataRow>` para lookups em tempo constante `O(1)` entre a tabela fato e dimensões.
- **Filtragem cruzada com exclusão própria (`applyCrossFilters`)**: permite seleção múltipla por visual preservando comparativos dentro do próprio gráfico enquanto filtra KPIs e tabelas.
- **Agrupamento, agregação e parsers (`groupAndAggregate`, `parseDelimitedText`, `parseJsonToTable`)**: ordenação cronológica natural de meses em português (`Jan`–`Dez`), tratamento de valores brasileiros e exportação compatível com Excel.

### Segurança e regras do Firestore (`firestore.rules`)

- **Negação padrão global** (`allow read, write: if false;`) com acesso estrito ao documento `/users/{userId}` apenas para o próprio titular autenticado (`request.auth.uid == userId`).
- **`list` desabilitado** (`if false`) para impedir enumeração de usuários/PII.
- Validação rigorosa de tipos, tamanhos, regex de e-mail/URL, provedores permitidos e timestamps `createdAt`/`updatedAt == request.time`, auditada via ESLint com `@firebase/eslint-plugin-security-rules`.

### Isolamento de workspaces e persistência

Cada conta real possui chaves isoladas no `localStorage` por módulo e por `userId`, evitando qualquer cruzamento de dados entre usuários ou entre módulos:

- **BI Visão Empresarial**: `bi_visao_empresarial_workspace_user_${userId}_v1`
- **BI Visão Jurídica**: `bi_visao_juridica_user_${userId}_v1`
- **BI Visão Contábil**: `bi_visao_contabil_user_${userId}_v1`

Contas de demonstração e visitantes operam exclusivamente em memória, removendo proativamente chaves legadas de demonstração na inicialização e no logout. Tokens de acesso Pro também são mantidos exclusivamente na memória do estado React (`X-Pro-Token`), nunca gravados em `localStorage`.

### Avaliação segura de fórmulas e resiliência

- `evaluateFormulaOnRow` implementa um **parser descendente recursivo** próprio para expressões aritméticas com colunas calculadas (`+`, `-`, `*`, `/`, parênteses e `[Coluna]`), sem uso de `eval` ou `new Function`.
- `ErrorBoundary` global na raiz (`src/main.tsx`), sanitização contra `javascript:` em URLs de checkout e renderização segura sem `dangerouslySetInnerHTML` no chatbot.

---

## Tecnologias utilizadas

| Tecnologia | Versão | Função |
| --- | --- | --- |
| **React** | `^19.0.1` | Interface modular em componentes funcionais e hooks |
| **TypeScript** | `^7.0.2` | Tipagem estática ponta a ponta (cliente e servidor) |
| **Vite** | `^8.3.0` | Empacotador e middleware de desenvolvimento |
| **Express + TSX** | `^4.21.2` / `^4.21.0` | Servidor HTTP/API em TypeScript |
| **Tailwind CSS** | `^4.3.3` | Sistema de estilos utilitários (`@tailwindcss/vite`) |
| **Recharts** | `^3.11.3` | Renderização interativa de gráficos SVG |
| **Lucide React** | `^0.546.0` | Biblioteca de ícones |
| **Firebase** | `^13.5.1` | Autenticação (Google + E-mail/Senha) e Cloud Firestore |
| **Google GenAI SDK** | `^2.4.0` | Integração Gemini via Interactions API (`server.ts`) |
| **Stripe Node SDK** | `^23.4.0` | Checkout, verificação de sessão e webhooks |
| **vite-plugin-pwa** | `^2.0.0` | Manifesto Web App e Service Worker (Workbox) |
| **ESLint + Security Rules** | `^10.17.0` / `^0.0.2` | Auditoria estática das regras do Firestore |

**Tipografia** (Google Fonts em `index.html`):
- `Plus Jakarta Sans` — títulos, cabeçalhos e navegação
- `DM Sans` — corpo de texto e controles
- `JetBrains Mono` — métricas numéricas (`tabular-nums`), eixos, códigos CNJ/CNPJ e fórmulas

---

## Estrutura do projeto

```text
.
├── server.ts                         # Servidor Express + Vite, API Gemini, Stripe Checkout e Webhook
├── index.html                        # Entrada HTML (pt-BR), metas PWA/iOS e fontes
├── package.json                      # Dependências e scripts npm
├── tsconfig.json                     # Configuração TypeScript
├── vite.config.ts                    # Configuração Vite, Tailwind v4 e VitePWA/Workbox
├── eslint.config.mjs                 # ESLint com plugin de segurança do Firestore
├── .env.example                      # Modelo de variáveis de ambiente (sem segredos)
├── firebase-applet-config.json       # Configuração pública do projeto Firebase Web
├── firebase-blueprint.json           # Schema formal das entidades do Firestore
├── firestore.rules                   # Regras de segurança owner-only com default-deny
├── security_spec.md                  # Especificação de segurança da aplicação
├── metadata.json                     # Metadados e capacidades declaradas
├── LICENSE                           # Licença Proprietária (Todos os Direitos Reservados)
├── public/                           # Ícones PWA, apple-touch-icon, favicon e assets públicos
└── src/
    ├── main.tsx                      # Bootstrap do React envolvido por ErrorBoundary
    ├── index.css                     # Tema Tailwind v4, scrollbars e ajustes mobile/touch
    ├── firebase.ts                   # Inicialização Firebase, syncUserProfile e tratamento de erros
    ├── App.tsx                       # Shell principal, roteamento por hash (#/, #/juridico, #/contabil) e sessão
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
    │   ├── dataEngine.ts             # Join estrela, filtros, agregações, parsers, fórmulas e export
    │   └── assistantContext.ts       # Resumos seguros dos dados ativos para o modo Análise Pro
    ├── components/
    │   ├── AuthScreen.tsx            # Telas de entrada (Empresarial, Jurídica e Contábil)
    │   ├── AssistantWidget.tsx       # Chatbot Gemini (Suporte, Análise Pro e checkout Stripe)
    │   ├── ReportCanvas.tsx          # Grade responsiva do relatório, filtros ativos e páginas
    │   ├── VisualRenderer.tsx        # Renderizador dos 9 tipos de visuais (Recharts + tabela/filtro)
    │   ├── RightInspector.tsx        # Painéis Visualizações e Dados (lateral / drawer mobile)
    │   ├── DataView.tsx              # Grade tabular, busca, estatísticas e colunas calculadas
    │   ├── ModelView.tsx             # Diagrama esquema estrela arrastável em SVG
    │   ├── ImportModal.tsx           # Importação CSV/TSV/JSON, colagem e modelos (demo)
    │   ├── ExportModal.tsx           # Exportação CSV/JSON e limpeza/restauração do workspace
    │   ├── PWAInstallButton.tsx      # Botão e modal com portal para instalação do app
    │   └── ErrorBoundary.tsx         # Barreira de erro global com recuperação
    ├── juridico/                     # Módulo BI Visão Jurídica (#/juridico)
    │   ├── JuridicoApp.tsx           # Shell, isolamento de workspace por usuário e navegação
    │   ├── JuridicoOverview.tsx      # Visão geral e indicadores da carteira jurídica
    │   ├── JuridicoAgenda.tsx        # Calendário mensal e agenda de audiências
    │   ├── JuridicoDeadlines.tsx     # Gestão de prazos e calculadora de dias úteis/corridos
    │   ├── JuridicoCases.tsx         # Processos (CNJ), valor da causa e linha do tempo
    │   ├── JuridicoClients.tsx       # Carteira de clientes PF/PJ
    │   ├── JuridicoProfile.tsx       # Perfil do escritório (OAB) e exportação CSV/JSON
    │   ├── data.ts                   # Workspaces em branco e demonstração jurídica
    │   ├── types.ts                  # Tipagens do módulo jurídico
    │   └── utils.ts                  # Utilitários de datas, dias úteis e exportação CSV
    └── contabil/                     # Módulo BI Visão Contábil (#/contabil)
        ├── ContabilApp.tsx           # Shell, isolamento de workspace por usuário e navegação
        ├── ContabilOverview.tsx      # Indicadores de honorários, regimes e obrigações
        ├── ContabilObligations.tsx   # Obrigações fiscais + simulador tributário rápido
        ├── ContabilClosing.tsx       # Checklist de fechamento mensal em 6 etapas por empresa
        ├── ContabilCashflow.tsx      # Controle financeiro de receitas e despesas
        ├── ContabilClients.tsx       # Carteira de empresas (CNPJ e regime tributário)
        ├── ContabilProfile.tsx       # Perfil do escritório (CRC) e exportação CSV/JSON
        ├── data.ts                   # Workspaces em branco e demonstração contábil
        ├── types.ts                  # Tipagens do módulo contábil
        └── utils.ts                  # Utilitários tributários, datas, formatação e CSV
```

---

## Como executar localmente

### Pré-requisitos

- **Node.js** (versão 22+ recomendada)
- **npm** (ou gerenciador compatível)
- Projeto **Firebase** configurado caso utilize autenticação Google / E-mail em ambiente próprio (`firebase-applet-config.json` na raiz e provedores ativados em *Authentication → Sign-in method*).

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

3. Crie um arquivo `.env` na raiz a partir do modelo `.env.example` e configure as variáveis desejadas (nunca versione o arquivo `.env`).

4. Inicie o servidor completo (Express + Vite) na porta `3000`:
   ```bash
   npm run dev
   ```
   A aplicação estará disponível em `http://localhost:3000` (módulos acessíveis em `#/`, `#/juridico` e `#/contabil`).

5. Para gerar e testar o build de produção (incluindo Service Worker e manifesto PWA):
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

---

## Variáveis de ambiente

Consulte o arquivo `.env.example` para a lista completa de variáveis suportadas no servidor:

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `GEMINI_API_KEY` | Sim (para IA) | Chave da API Gemini utilizada exclusivamente no servidor pelo Assistente Visão |
| `APP_URL` | Recomendada | URL base da aplicação usada nos redirecionamentos de retorno do Stripe Checkout |
| `STRIPE_SECRET_KEY` | Para checkout | Chave secreta ou restrita do Stripe (`sk_...` ou `rk_...`) para criar e verificar sessões |
| `STRIPE_PRO_PRICE_ID` | Opcional | ID de preço do Stripe (`price_...`); detecta automaticamente pagamento avulso ou assinatura |
| `PRO_PRICE_CENTS` | Opcional | Valor padrão em centavos BRL quando `STRIPE_PRO_PRICE_ID` não é definido (padrão `2990` = R$ 29,90) |
| `STRIPE_WEBHOOK_SECRET` | Opcional | Segredo de assinatura (`whsec_...`) para o endpoint `/api/payments/webhook` |
| `PRO_ACCESS_CODE` | Opcional | Código de acesso alternativo validado no servidor para liberar o modo Análise Pro |
| `PRO_ALLOWED_EMAILS` | Opcional | Lista separada por vírgulas de e-mails verificados com acesso Pro |
| `PRO_PRIORITY_EMAILS` | Opcional | Lista separada por vírgulas de e-mails verificados com Licença Prioritária |

---

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Express + Vite em TypeScript via `tsx server.ts` na porta `3000` |
| `npm run start` | Executa o servidor em produção (`node server.ts`, requer Node.js compatível ou transpiled) |
| `npm run build` | Gera o build de produção em `dist/`, incluindo `manifest.webmanifest` e Service Worker |
| `npm run preview` | Pré-visualiza os arquivos estáticos de `dist/` via Vite |
| `npm run lint` | Executa a verificação de tipos TypeScript (`tsc --noEmit`) |
| `npm run clean` | Remove os diretórios/arquivos de build (`dist`, `server.js`) |
| `npx eslint firestore.rules` | Audita estaticamente as regras de segurança do Cloud Firestore |

---

## Licença

Este projeto é distribuído sob **Licença Proprietária — Todos os Direitos Reservados**. Consulte o arquivo [`LICENSE`](./LICENSE) para obter os termos completos de uso e licenciamento.

---

## Créditos e contato

Desenvolvido por **// F3LIPY //**  
Contato: `F3LIPY@PROTON.ME`
