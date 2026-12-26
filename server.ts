import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import Stripe from 'stripe';

type AssistantMode = 'support' | 'analysis';
type AssistantModule = 'auth' | 'empresarial' | 'juridico' | 'contabil';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = 'gemini-helium';
const PRO_TOKEN_SECRET =
  process.env.PRO_TOKEN_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const PRO_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const PAID_ACCESS_DEFAULT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface PaidGrant {
  expiresAt: number;
  sessionId: string;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface CachedProPricing {
  priceLabel: string;
  billingMode: 'payment' | 'subscription';
  intervalLabel: string;
  fetchedAt: number;
}

const paidUids = new Map<string, PaidGrant>();
const paidEmails = new Map<string, PaidGrant>();
const paidSessionIds = new Set<string>();
const revokedSessionIds = new Set<string>();
const subscriptionToIdentity = new Map<
  string,
  { uid?: string; email?: string; sessionId: string }
>();
const paymentIntentToSession = new Map<string, string>();
const sessionToIdentity = new Map<
  string,
  { uid?: string; email?: string; subscriptionId?: string }
>();
let cachedProPricing: CachedProPricing | null = null;

const OWNER_PRIORITY_EMAIL = 'felipemfg2t@gmail.com';

function getPriorityEmails(): Set<string> {
  const raw = process.env.PRO_PRIORITY_EMAILS ?? '';
  const list = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return new Set([OWNER_PRIORITY_EMAIL, ...list]);
}

function getAllowedEmails(): Set<string> {
  const raw = process.env.PRO_ALLOWED_EMAILS ?? '';
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim() ?? '';
  if (!key || (!key.startsWith('sk_') && !key.startsWith('rk_'))) return null;
  return new Stripe(key);
}

function isStripeConfigured(): boolean {
  return Boolean(getStripeClient());
}

function isProConfigured(): boolean {
  const code = process.env.PRO_ACCESS_CODE?.trim() ?? '';
  return code.length > 0 || getAllowedEmails().size > 0 || isStripeConfigured();
}

function getProPriceCents(): number {
  const raw = Number(process.env.PRO_PRICE_CENTS);
  if (Number.isInteger(raw) && raw >= 100 && raw <= 10_000_000) return raw;
  return 2990;
}

function formatCurrencyAmount(amountCents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amountCents / 100);
  } catch {
    return `R$ ${(amountCents / 100).toFixed(2).replace('.', ',')}`;
  }
}

function getConfiguredStripePriceId(): string {
  const raw = process.env.STRIPE_PRO_PRICE_ID?.trim() ?? '';
  return /^price_[a-zA-Z0-9_]{4,}$/.test(raw) ? raw : '';
}

async function resolveProPricing(): Promise<Omit<CachedProPricing, 'fetchedAt'>> {
  const stripe = getStripeClient();
  const priceId = getConfiguredStripePriceId();
  if (stripe && priceId) {
    if (cachedProPricing && Date.now() - cachedProPricing.fetchedAt < 5 * 60_000) {
      return {
        priceLabel: cachedProPricing.priceLabel,
        billingMode: cachedProPricing.billingMode,
        intervalLabel: cachedProPricing.intervalLabel,
      };
    }
    try {
      const price = await stripe.prices.retrieve(priceId);
      if (price.unit_amount && price.currency) {
        const isRecurring = Boolean(price.recurring);
        const interval = price.recurring?.interval;
        const intervalLabel =
          interval === 'year' ? '/ano' : interval === 'month' ? '/mês' : ' (pagamento único)';
        const resolved: CachedProPricing = {
          priceLabel: formatCurrencyAmount(price.unit_amount, price.currency),
          billingMode: isRecurring ? 'subscription' : 'payment',
          intervalLabel: isRecurring ? intervalLabel : ' (acesso 30 dias)',
          fetchedAt: Date.now(),
        };
        cachedProPricing = resolved;
        return {
          priceLabel: resolved.priceLabel,
          billingMode: resolved.billingMode,
          intervalLabel: resolved.intervalLabel,
        };
      }
    } catch (err) {
      console.error('Erro ao consultar STRIPE_PRO_PRICE_ID:', err instanceof Error ? err.message : String(err));
    }
  }
  return {
    priceLabel: formatCurrencyAmount(getProPriceCents(), 'brl'),
    billingMode: 'payment',
    intervalLabel: ' (acesso 30 dias)',
  };
}

function getTrustedAppBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to validated host header
    }
  }
  const rawHost = (req.header('x-forwarded-host') || req.header('host') || '')
    .split(',')[0]
    .trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)
    ? rawHost
    : `localhost:${PORT}`;
  const rawProto = (req.header('x-forwarded-proto') || req.protocol || 'http')
    .split(',')[0]
    .trim();
  const proto = rawProto === 'https' ? 'https' : 'http';
  return `${proto}://${safeHost}`;
}

function grantPaidAccess(params: {
  sessionId: string;
  uid?: string;
  email?: string;
  subscriptionId?: string;
  paymentIntentId?: string;
  expiresAt?: number;
}): void {
  const { sessionId, uid, email, subscriptionId, paymentIntentId } = params;
  if (!sessionId || revokedSessionIds.has(sessionId)) return;
  const expiresAt = params.expiresAt ?? Date.now() + PAID_ACCESS_DEFAULT_TTL_MS;
  paidSessionIds.add(sessionId);

  const normalizedUid = uid?.trim() || undefined;
  const normalizedEmail = email?.trim().toLowerCase() || undefined;

  sessionToIdentity.set(sessionId, {
    uid: normalizedUid,
    email: normalizedEmail,
    subscriptionId,
  });
  if (normalizedUid) {
    paidUids.set(normalizedUid, { expiresAt, sessionId });
  }
  if (normalizedEmail) {
    paidEmails.set(normalizedEmail, { expiresAt, sessionId });
  }
  if (subscriptionId) {
    subscriptionToIdentity.set(subscriptionId, {
      uid: normalizedUid,
      email: normalizedEmail,
      sessionId,
    });
  }
  if (paymentIntentId) {
    paymentIntentToSession.set(paymentIntentId, sessionId);
  }
}

function revokePaidAccess(sessionId: string): void {
  if (!sessionId) return;
  revokedSessionIds.add(sessionId);
  paidSessionIds.delete(sessionId);
  const identity = sessionToIdentity.get(sessionId);
  if (identity?.uid && paidUids.get(identity.uid)?.sessionId === sessionId) {
    paidUids.delete(identity.uid);
  }
  if (identity?.email && paidEmails.get(identity.email)?.sessionId === sessionId) {
    paidEmails.delete(identity.email);
  }
  if (identity?.subscriptionId) {
    subscriptionToIdentity.delete(identity.subscriptionId);
  }
  sessionToIdentity.delete(sessionId);
}

function hasActivePaidGrant(user: VerifiedFirebaseUser): boolean {
  const now = Date.now();
  const uidGrant = paidUids.get(user.uid);
  if (uidGrant && uidGrant.expiresAt > now && !revokedSessionIds.has(uidGrant.sessionId)) {
    return true;
  }
  if (user.emailVerified && user.email) {
    const emailGrant = paidEmails.get(user.email.trim().toLowerCase());
    if (
      emailGrant &&
      emailGrant.expiresAt > now &&
      !revokedSessionIds.has(emailGrant.sessionId)
    ) {
      return true;
    }
  }
  return false;
}

function safeEqualSecret(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function signProToken(subject: string): { token: string; expiresAt: string } {
  const exp = Date.now() + PRO_TOKEN_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ sub: subject, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', PRO_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return {
    token: `${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

function verifyProToken(token: string): 'paid' | 'code' | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', PRO_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualSecret(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null;
    if (typeof decoded.sub === 'string' && decoded.sub.startsWith('stripe:')) {
      const sessionId = decoded.sub.slice('stripe:'.length);
      if (!sessionId || revokedSessionIds.has(sessionId)) return null;
      return 'paid';
    }
    return 'code';
  } catch {
    return null;
  }
}

async function verifyFirebaseUser(idToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || idToken.length > 4096) return null;
  try {
    const apiKey = readFirebaseApiKey();
    if (!apiKey) return null;
    const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
      apiKey
    )}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user?.email) return null;
    return {
      uid: user.localId,
      email: user.email.trim().toLowerCase(),
      emailVerified: user.emailVerified === true,
    };
  } catch {
    return null;
  }
}

let cachedFirebaseApiKey: string | null = null;
function readFirebaseApiKey(): string {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
  if (process.env.FIREBASE_WEB_API_KEY?.trim()) {
    cachedFirebaseApiKey = process.env.FIREBASE_WEB_API_KEY.trim();
    return cachedFirebaseApiKey;
  }
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: string };
      cachedFirebaseApiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
      return cachedFirebaseApiKey;
    }
  } catch {
    // Ignore missing/invalid config file
  }
  cachedFirebaseApiKey = '';
  return cachedFirebaseApiKey;
}

type ProEntitlementReason = 'priority' | 'paid' | 'code' | 'email';

async function checkProEntitlement(req: Request): Promise<ProEntitlementReason | null> {
  const authHeader = req.header('authorization') ?? '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const user = await verifyFirebaseUser(token);
    if (user) {
      if (user.emailVerified && getPriorityEmails().has(user.email)) return 'priority';
      if (hasActivePaidGrant(user)) return 'paid';
      const allowed = getAllowedEmails();
      if (user.emailVerified && allowed.has(user.email)) return 'email';
    }
  }
  const proHeader = req.header('x-pro-token')?.trim() ?? '';
  if (proHeader) {
    const verified = verifyProToken(proHeader);
    if (verified) return verified;
  }
  return null;
}

const rateBuckets = new Map<string, RateBucket>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

const MODULE_LABELS: Record<AssistantModule, string> = {
  auth: 'Tela de Acesso (Login / Cadastro)',
  empresarial: 'BI Visão Empresarial',
  juridico: 'BI Visão Jurídica',
  contabil: 'BI Visão Contábil',
};

function buildSystemInstruction(
  mode: AssistantMode,
  activeModule: AssistantModule,
  contextSummary: string
): string {
  const moduleName = MODULE_LABELS[activeModule];

  if (mode === 'analysis') {
    return [
      `Você é o Assistente Analítico Pro da plataforma BI Visão (módulo ativo: ${moduleName}).`,
      'Responda sempre em português do Brasil, de forma objetiva, executiva e acionável.',
      'Use exclusivamente os dados resumidos fornecidos abaixo para embasar números, comparações, alertas e recomendações.',
      'Nunca invente métricas ou registros que não estejam no resumo. Se faltar alguma informação, diga claramente o que está faltando e como cadastrar ou importar.',
      'Estruture a resposta com tópicos curtos, negrito em pontos-chave e números formatados no padrão brasileiro (R$ 1.234,56 / dd/mm/aaaa).',
      'Não use HTML nem tabelas markdown extensas. Prefira listas curtas e claras.',
      '',
      '--- RESUMO DOS DADOS ATUAIS DO USUÁRIO ---',
      contextSummary || '(Sem dados carregados neste módulo no momento.)',
      '--- FIM DO RESUMO ---',
    ].join('\n');
  }

  return [
    `Você é o Assistente de Suporte da plataforma BI Visão (módulo ativo: ${moduleName}).`,
    'Seu papel é EXCLUSIVAMENTE ajudar os usuários a utilizarem o aplicativo no dia a dia, respondendo dúvidas de navegação, cadastro, importação, exportação e boas práticas de uso.',
    'Responda sempre em português do Brasil, com tom claro, cordial, direto e objetivo (idealmente em poucos parágrafos curtos ou passos numerados).',
    'Conhecimento do aplicativo:',
    '- A plataforma reúne 3 módulos no mesmo endereço:',
    '  1) BI Visão Empresarial (#/): importação de arquivos CSV, TSV, JSON ou planilhas coladas ("Obter dados"); criação de gráficos (Colunas, Barras, Linha, Área, Rosca, Dispersão, Cartão KPI, Tabela e Filtro); filtragem cruzada clicando em barras/fatias; aba Dados (visualização tabular e colunas calculadas); aba Modelo (esquema estrela e relacionamentos); Exportação em CSV/JSON/PDF e impressão.',
    '  2) BI Visão Jurídica (#/juridico): botão no canto inferior esquerdo; módulos Visão geral, Agenda (calendário mensal e audiências), Prazos (com calculadora automática em dias úteis ou corridos), Processos (número CNJ, status, valor da causa e linha do tempo de andamentos), Clientes (PF/PJ) e Escritório (OAB e exportação CSV/JSON).',
    '  3) BI Visão Contábil (#/contabil): botão no canto inferior direito; módulos Visão geral (honorários por regime e obrigações por esfera), Obrigações (federal/estadual/municipal/trabalhista/societária + simulador tributário rápido para Simples Nacional, Lucro Presumido e MEI), Fechamento mensal (checklist de 6 etapas por empresa), Financeiro (honorários e despesas), Empresas (carteira com CNPJ, regime e honorário) e Escritório (CRC e exportação CSV/JSON).',
    '- Contas e privacidade: contas reais criadas com e-mail/Google começam em branco e salvam automaticamente por usuário; a conta de demonstração (Marius Corvello) e visitantes em modo demo nunca salvam alterações após sair.',
    '- Instalação PWA: botão "Instalar app" / "Baixar aplicativo" no cabeçalho, menu da conta ou rodapé da tela de login.',
    '- Se o usuário pedir análise direta dos números, planilhas, processos ou honorários dele, explique gentilmente que o modo gratuito cobre suporte de uso e convide-o a alternar para a aba "Análise Pro" no topo do chat.',
    'Não invente recursos que não existem e não forneça conselhos jurídicos ou fiscais vinculantes (apenas orientações de uso do sistema).',
  ].join('\n');
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeMessages(raw: unknown): ChatMessageInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const trimmed = raw.slice(-10);
  const result: ChatMessageInput[] = [];
  for (const item of trimmed) {
    if (!item || typeof item !== 'object') return null;
    const candidate = item as { role?: unknown; text?: unknown };
    if (candidate.role !== 'user' && candidate.role !== 'assistant') return null;
    if (typeof candidate.text !== 'string') return null;
    const text = candidate.text.trim().slice(0, 2000);
    if (!text) continue;
    result.push({ role: candidate.role, text });
  }
  if (result.length === 0 || result[result.length - 1]?.role !== 'user') return null;
  return result;
}

function formatConversationPrompt(messages: ChatMessageInput[]): string {
  if (messages.length === 1) return messages[0].text;
  return messages
    .map((m) => `${m.role === 'user' ? 'Usuário' : 'Assistente'}: ${m.text}`)
    .join('\n\n');
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Stripe webhook MUST receive raw body BEFORE express.json() for signature verification
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? '';
      if (!stripe || !webhookSecret.startsWith('whsec_')) {
        res.status(503).json({ error: 'Webhook Stripe não configurado.' });
        return;
      }

      const sig = req.header('stripe-signature');
      if (!sig || !Buffer.isBuffer(req.body)) {
        res.status(400).json({ error: 'Assinatura de webhook ausente ou inválida.' });
        return;
      }

      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } catch (err) {
        console.error(
          'Falha na verificação do webhook Stripe:',
          err instanceof Error ? err.message : String(err)
        );
        res.status(400).json({ error: 'Assinatura inválida.' });
        return;
      }

      if (
        event.type === 'checkout.session.completed' ||
        event.type === 'checkout.session.async_payment_succeeded'
      ) {
        const session = event.data.object as Stripe.Checkout.Session;
        const isPaid =
          event.type === 'checkout.session.async_payment_succeeded' ||
          session.payment_status === 'paid';
        if (isPaid && session.id) {
          const subscriptionId =
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription?.id;
          const paymentIntentId =
            typeof session.payment_intent === 'string'
              ? session.payment_intent
              : session.payment_intent?.id;
          grantPaidAccess({
            sessionId: session.id,
            uid: session.metadata?.userId || undefined,
            email:
              session.metadata?.userEmail ||
              session.customer_details?.email ||
              session.customer_email ||
              undefined,
            subscriptionId,
            paymentIntentId,
            expiresAt:
              session.mode === 'subscription'
                ? Date.now() + 35 * 24 * 60 * 60 * 1000
                : Date.now() + PAID_ACCESS_DEFAULT_TTL_MS,
          });
        }
      } else if (event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as Stripe.Subscription;
        const identity = subscriptionToIdentity.get(subscription.id);
        if (identity?.sessionId) {
          revokePaidAccess(identity.sessionId);
        }
      } else if (event.type === 'charge.refunded') {
        const charge = event.data.object as Stripe.Charge;
        const piId =
          typeof charge.payment_intent === 'string'
            ? charge.payment_intent
            : charge.payment_intent?.id;
        if (piId) {
          const sessionId = paymentIntentToSession.get(piId);
          if (sessionId) revokePaidAccess(sessionId);
        }
      }

      res.json({ received: true });
    }
  );

  app.use(express.json({ limit: '256kb' }));

  // Check Pro mode availability, pricing & caller entitlement
  app.get('/api/assistant/status', async (req: Request, res: Response) => {
    const [reason, pricing] = await Promise.all([
      checkProEntitlement(req),
      resolveProPricing(),
    ]);
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      proConfigured: isProConfigured(),
      stripeConfigured: isStripeConfigured(),
      proPriceLabel: pricing.priceLabel,
      proBillingMode: pricing.billingMode,
      proIntervalLabel: pricing.intervalLabel,
      hasProAccess: Boolean(reason),
      isPriority: reason === 'priority',
      reason,
    });
  });

  // Create server-verified Stripe Checkout session (card, Pix & dynamic methods)
  app.post('/api/payments/create-checkout-session', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`checkout:${ip}`, 10, 60_000)) {
      res.status(429).json({
        error: 'Muitas tentativas seguidas. Aguarde um minuto e tente novamente.',
      });
      return;
    }

    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        error: 'O pagamento online está indisponível no momento.',
      });
      return;
    }

    const body = (req.body ?? {}) as { module?: unknown };
    const moduleHashMap: Record<AssistantModule, string> = {
      auth: '',
      empresarial: '',
      juridico: '#/juridico',
      contabil: '#/contabil',
    };
    const safeModule: AssistantModule =
      typeof body.module === 'string' && body.module in moduleHashMap
        ? (body.module as AssistantModule)
        : 'empresarial';
    const moduleHash = moduleHashMap[safeModule];

    let verifiedUser: VerifiedFirebaseUser | null = null;
    const authHeader = req.header('authorization') ?? '';
    if (authHeader.startsWith('Bearer ')) {
      verifiedUser = await verifyFirebaseUser(authHeader.slice(7).trim());
    }

    const baseUrl = getTrustedAppBaseUrl(req);
    const successUrl = `${baseUrl}/?checkout_session={CHECKOUT_SESSION_ID}${moduleHash}`;
    const cancelUrl = `${baseUrl}/?checkout_canceled=1${moduleHash}`;
    const configuredPriceId = getConfiguredStripePriceId();

    try {
      let mode: 'payment' | 'subscription' = 'payment';
      let lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];

      if (configuredPriceId) {
        const priceObj = await stripe.prices.retrieve(configuredPriceId);
        mode = priceObj.recurring ? 'subscription' : 'payment';
        lineItems = [{ price: configuredPriceId, quantity: 1 }];
      } else {
        lineItems = [
          {
            quantity: 1,
            price_data: {
              currency: 'brl',
              unit_amount: getProPriceCents(),
              product_data: {
                name: 'BI Visão — Análise Pro (IA)',
                description:
                  'Acesso por 30 dias à análise executiva de dados nos módulos Empresarial, Jurídico e Contábil.',
              },
            },
          },
        ];
      }

      const session = await stripe.checkout.sessions.create({
        mode,
        line_items: lineItems,
        locale: 'pt-BR',
        success_url: successUrl,
        cancel_url: cancelUrl,
        allow_promotion_codes: true,
        customer_email: verifiedUser?.emailVerified ? verifiedUser.email : undefined,
        client_reference_id: verifiedUser?.uid,
        metadata: {
          product: 'bi_visao_pro',
          module: safeModule,
          ...(verifiedUser ? { userId: verifiedUser.uid, userEmail: verifiedUser.email } : {}),
        },
      });

      if (!session.url) {
        res.status(502).json({
          error: 'Não foi possível gerar o link de pagamento agora. Tente novamente.',
        });
        return;
      }

      res.json({
        checkoutUrl: session.url,
        sessionId: session.id,
        mode,
      });
    } catch (err) {
      console.error(
        'Erro ao criar sessão Stripe Checkout:',
        err instanceof Error ? err.message : String(err)
      );
      res.status(502).json({
        error: 'Não foi possível iniciar o checkout agora. Tente novamente em instantes.',
      });
    }
  });

  // Directly verify a completed Stripe Checkout session & issue server-signed Pro token
  app.get('/api/payments/verify-session', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`verify:${ip}`, 15, 60_000)) {
      res.status(429).json({
        error: 'Muitas verificações seguidas. Aguarde alguns segundos.',
      });
      return;
    }

    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({ error: 'Stripe não está configurado neste ambiente.' });
      return;
    }

    const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
    if (!/^cs_[a-zA-Z0-9_]{8,180}$/.test(sessionId)) {
      res.status(400).json({ error: 'Identificador de sessão inválido.' });
      return;
    }

    if (revokedSessionIds.has(sessionId)) {
      res.status(403).json({
        error: 'Este pagamento foi reembolsado ou cancelado.',
      });
      return;
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.metadata?.product !== 'bi_visao_pro') {
        res.status(403).json({ error: 'Sessão de pagamento não pertence ao plano BI Visão Pro.' });
        return;
      }

      // If the session was bound to a signed-in user, verify caller matches that user
      if (session.metadata?.userId) {
        const authHeader = req.header('authorization') ?? '';
        const caller = authHeader.startsWith('Bearer ')
          ? await verifyFirebaseUser(authHeader.slice(7).trim())
          : null;
        if (!caller || caller.uid !== session.metadata.userId) {
          res.status(403).json({
            error: 'Entre com a mesma conta utilizada na compra para ativar o acesso Pro.',
          });
          return;
        }
      }

      if (session.payment_status !== 'paid') {
        res.status(402).json({
          paid: false,
          status: session.payment_status,
          error:
            'O pagamento ainda está pendente de confirmação (comum em Pix ou boleto). Assim que compensar, clique em verificar novamente.',
        });
        return;
      }

      const subscriptionId =
        typeof session.subscription === 'string'
          ? session.subscription
          : session.subscription?.id;
      const paymentIntentId =
        typeof session.payment_intent === 'string'
          ? session.payment_intent
          : session.payment_intent?.id;
      const expiresAt =
        session.mode === 'subscription'
          ? Date.now() + 35 * 24 * 60 * 60 * 1000
          : Date.now() + PAID_ACCESS_DEFAULT_TTL_MS;

      grantPaidAccess({
        sessionId: session.id,
        uid: session.metadata?.userId || undefined,
        email:
          session.metadata?.userEmail ||
          session.customer_details?.email ||
          session.customer_email ||
          undefined,
        subscriptionId,
        paymentIntentId,
        expiresAt,
      });

      const issued = signProToken(`stripe:${session.id}`);
      res.json({
        paid: true,
        token: issued.token,
        expiresAt: issued.expiresAt,
        message: 'Pagamento confirmado! Modo Análise Pro ativado.',
      });
    } catch (err) {
      console.error(
        'Erro ao verificar sessão Stripe:',
        err instanceof Error ? err.message : String(err)
      );
      res.status(502).json({
        error: 'Não foi possível confirmar o pagamento junto ao Stripe agora.',
      });
    }
  });

  // Activate paid Pro mode with server-verified access code
  app.post('/api/assistant/activate-pro', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`pro:${ip}`, 8, 60_000)) {
      res.status(429).json({
        error: 'Muitas tentativas seguidas. Aguarde um minuto e tente novamente.',
      });
      return;
    }

    const configuredCode = process.env.PRO_ACCESS_CODE?.trim() ?? '';
    if (!configuredCode) {
      res.status(503).json({
        error:
          'A ativação por código Pro ainda não foi configurada pelo administrador do sistema.',
      });
      return;
    }

    const rawCode =
      typeof (req.body as { code?: unknown })?.code === 'string'
        ? (req.body as { code: string }).code.trim()
        : '';
    if (!rawCode || rawCode.length > 128) {
      res.status(400).json({ error: 'Informe um código de ativação válido.' });
      return;
    }

    if (!safeEqualSecret(rawCode, configuredCode)) {
      res.status(401).json({ error: 'Código de acesso inválido.' });
      return;
    }

    const issued = signProToken('pro_code');
    res.json({
      token: issued.token,
      expiresAt: issued.expiresAt,
      message: 'Modo Análise Pro ativado para esta sessão.',
    });
  });

  // Gemini-powered chat endpoint (support / server-gated Pro & priority analysis)
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    const entitlement = await checkProEntitlement(req);
    const isPriority = entitlement === 'priority';
    const maxPerMinute = isPriority ? 60 : 25;

    if (!checkRateLimit(`chat:${isPriority ? 'prio:' : ''}${ip}`, maxPerMinute, 60_000)) {
      res.status(429).json({
        error: 'Limite temporário de mensagens atingido. Aguarde alguns segundos.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      mode?: unknown;
      module?: unknown;
      messages?: unknown;
      contextSummary?: unknown;
    };

    const mode: AssistantMode = body.mode === 'analysis' ? 'analysis' : 'support';
    const validModules: AssistantModule[] = ['auth', 'empresarial', 'juridico', 'contabil'];
    const activeModule: AssistantModule = validModules.includes(body.module as AssistantModule)
      ? (body.module as AssistantModule)
      : 'empresarial';

    const messages = sanitizeMessages(body.messages);
    if (!messages) {
      res.status(400).json({ error: 'Mensagem inválida. Escreva sua pergunta e tente novamente.' });
      return;
    }

    // Strict server-side entitlement check for the paid Analysis mode
    if (mode === 'analysis' && !entitlement) {
      res.status(403).json({
        code: 'PRO_REQUIRED',
        error:
          'A Análise de Dados com IA faz parte do modo Pro (pago). Ative seu acesso para continuar.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'O serviço de assistência está temporariamente indisponível.',
      });
      return;
    }

    // Free support mode strictly ignores any client-supplied data context
    const safeContext =
      mode === 'analysis' && typeof body.contextSummary === 'string'
        ? body.contextSummary.slice(0, 16_000)
        : '';

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: buildSystemInstruction(mode, activeModule, safeContext),
        input: formatConversationPrompt(messages),
        generation_config: { thinking_level: isPriority && mode === 'analysis' ? 'medium' : 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'Não foi possível obter uma resposta do assistente agora. Tente novamente.',
        });
        return;
      }

      res.json({ reply, mode, module: activeModule });
    } catch (err: unknown) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const rawMsg = err instanceof Error ? err.message : String(err);
      console.error('Erro na chamada Gemini:', status, rawMsg);

      if (status === 403 || status === 400) {
        res.status(status).json({
          error:
            'Não foi possível autenticar com a API do Gemini. Confira a chave configurada em Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'A cota de solicitações do assistente foi atingida no momento. Tente novamente em instantes.',
        });
        return;
      }
      res.status(502).json({
        error: 'Ocorreu uma falha ao consultar o assistente de IA. Tente novamente em instantes.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (disableHmr) {
      // Vite 8 injects /@vite/client and connects its HMR WebSocket even when hmr/ws are false.
      app.get('/@vite/client', async (_req: Request, res: Response, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) {
            next();
            return;
          }
          const patched = result.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR disabled by DISABLE_HMR=true */'
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            )
            .replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              'else return;'
            );
          res.type('text/javascript').set('Cache-Control', 'no-cache').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BI Visão server running on http://localhost:${PORT}`);
  });
}

void createApp();
