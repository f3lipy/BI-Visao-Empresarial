import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  HelpCircle,
  Lock,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';

export type AssistantModule = 'auth' | 'empresarial' | 'juridico' | 'contabil';
type AssistantMode = 'support' | 'analysis';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface AssistantStatus {
  geminiConfigured: boolean;
  proConfigured: boolean;
  stripeConfigured?: boolean;
  proPriceLabel?: string;
  proBillingMode?: 'payment' | 'subscription';
  proIntervalLabel?: string;
  hasProAccess: boolean;
  isPriority?: boolean;
  reason: 'priority' | 'paid' | 'code' | 'email' | null;
}

function isSafeStripeCheckoutUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && parsed.hostname === 'checkout.stripe.com';
  } catch {
    return false;
  }
}

interface AssistantWidgetProps {
  activeModule: AssistantModule;
  getContextSummary?: () => string;
  /** Offset from bottom to stay strictly above bottom navigation / footer bars */
  bottomOffsetClass?: string;
}

const MODULE_INFO: Record<
  AssistantModule,
  {
    name: string;
    accentBg: string;
    accentText: string;
    supportPrompts: string[];
    analysisPrompts: string[];
  }
> = {
  auth: {
    name: 'BI Visão',
    accentBg: 'bg-[#0F172A]',
    accentText: 'text-amber-300',
    supportPrompts: [
      'Como criar minha conta e começar em branco?',
      'O que fica salvo na conta de demonstração?',
      'Como instalar o aplicativo no celular?',
    ],
    analysisPrompts: [
      'Entre em um módulo para analisar seus dados.',
    ],
  },
  empresarial: {
    name: 'BI Visão Empresarial',
    accentBg: 'bg-[#0F172A]',
    accentText: 'text-amber-300',
    supportPrompts: [
      'Como importar uma planilha CSV ou JSON?',
      'Como funciona a filtragem cruzada nos gráficos?',
      'Como criar uma coluna calculada?',
    ],
    analysisPrompts: [
      'Resuma os principais indicadores deste painel.',
      'Quais categorias se destacam nos dados filtrados?',
      'Que pontos de atenção e ações você recomenda?',
    ],
  },
  juridico: {
    name: 'BI Visão Jurídica',
    accentBg: 'bg-[#1f242e]',
    accentText: 'text-amber-300',
    supportPrompts: [
      'Como calcular um prazo em dias úteis?',
      'Como registrar andamentos em um processo?',
      'Como exportar meus prazos e processos em CSV?',
    ],
    analysisPrompts: [
      'Quais prazos exigem atenção imediata?',
      'Analise a distribuição de processos e valor por área.',
      'Faça um resumo executivo da carteira jurídica.',
    ],
  },
  contabil: {
    name: 'BI Visão Contábil',
    accentBg: 'bg-[#132322]',
    accentText: 'text-teal-300',
    supportPrompts: [
      'Como usar o simulador tributário rápido?',
      'Como gerar o checklist de fechamento mensal?',
      'Como exportar clientes e obrigações em CSV?',
    ],
    analysisPrompts: [
      'Quais obrigações estão atrasadas ou críticas?',
      'Analise o resultado financeiro e os honorários por regime.',
      'Qual o panorama do fechamento mensal atual?',
    ],
  },
};

/** Safe lightweight inline markdown renderer (**bold** and bullets, no raw HTML) */
function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-neutral-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderMessageText(text: string, isUser: boolean): React.ReactNode {
  if (isUser) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="list-disc pl-4 space-y-1 my-1">
        {listItems.map((item, i) => (
          <li key={i}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list_${idx}`);
      return;
    }
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }
    flushList(`list_${idx}`);
    blocks.push(
      <p key={`p_${idx}`} className={blocks.length > 0 ? 'mt-1.5' : ''}>
        {renderInlineBold(line)}
      </p>
    );
  });
  flushList('list_end');
  return <div className="space-y-0.5 leading-relaxed">{blocks}</div>;
}

export const AssistantWidget: React.FC<AssistantWidgetProps> = ({
  activeModule,
  getContextSummary,
  bottomOffsetClass = 'bottom-[74px] md:bottom-[52px]',
}) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AssistantMode>('support');
  const [supportMessages, setSupportMessages] = useState<ChatMsg[]>([]);
  const [analysisMessages, setAnalysisMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Server-verified Pro token stored strictly in JS memory (never localStorage)
  const [proToken, setProToken] = useState<string>('');
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [activating, setActivating] = useState(false);
  const [activationMsg, setActivationMsg] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [creatingCheckout, setCreatingCheckout] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string>('');
  const [pendingSessionId, setPendingSessionId] = useState<string>('');
  const [paymentMsg, setPaymentMsg] = useState<{
    type: 'error' | 'success' | 'info';
    text: string;
  } | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const handledReturnRef = useRef(false);
  const info = MODULE_INFO[activeModule];
  const messages = mode === 'support' ? supportMessages : analysisMessages;
  const setMessages = mode === 'support' ? setSupportMessages : setAnalysisMessages;
  const canUseAnalysis = Boolean(status?.hasProAccess || proToken);

  const buildAuthHeaders = async (tokenOverride?: string): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const effectivePro = tokenOverride ?? proToken;
    if (effectivePro) {
      headers['X-Pro-Token'] = effectivePro;
    }
    try {
      const user = auth.currentUser;
      if (user) {
        const idToken = await user.getIdToken();
        if (idToken) headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Ignore if unauthenticated or offline
    }
    return headers;
  };

  const refreshStatus = async (tokenOverride?: string) => {
    try {
      const headers = await buildAuthHeaders(tokenOverride);
      const res = await fetch('/api/assistant/status', { headers });
      if (res.ok) {
        const data = (await res.json()) as AssistantStatus;
        setStatus(data);
      }
    } catch {
      // Ignore transient status check errors
    }
  };

  const verifyCheckoutSession = async (sessionId: string) => {
    const cleaned = sessionId.trim();
    if (!cleaned || verifyingPayment) return;
    setVerifyingPayment(true);
    setPaymentMsg(null);
    try {
      const headers = await buildAuthHeaders();
      const res = await fetch(
        `/api/payments/verify-session?session_id=${encodeURIComponent(cleaned)}`,
        { headers }
      );
      const data = (await res.json().catch(() => ({}))) as {
        paid?: boolean;
        token?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.paid || !data.token) {
        setPaymentMsg({
          type: res.status === 402 ? 'info' : 'error',
          text:
            data.error ??
            'Ainda não foi possível confirmar o pagamento. Se acabou de pagar via Pix, aguarde alguns instantes e tente novamente.',
        });
        return;
      }
      setProToken(data.token);
      setCheckoutUrl('');
      setPendingSessionId('');
      setPaymentMsg({
        type: 'success',
        text: data.message ?? 'Pagamento confirmado! Modo Análise Pro ativado.',
      });
      await refreshStatus(data.token);
    } catch {
      setPaymentMsg({
        type: 'error',
        text: 'Falha de conexão ao confirmar o pagamento. Tente novamente.',
      });
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handleStartCheckout = async () => {
    if (creatingCheckout) return;
    setPaymentMsg(null);
    setCreatingCheckout(true);
    try {
      const headers = await buildAuthHeaders();
      const res = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers,
        body: JSON.stringify({ module: activeModule }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        checkoutUrl?: string;
        sessionId?: string;
        error?: string;
      };
      if (!res.ok || !data.checkoutUrl || !data.sessionId) {
        setPaymentMsg({
          type: 'error',
          text: data.error ?? 'Não foi possível iniciar o checkout agora.',
        });
        return;
      }
      if (!isSafeStripeCheckoutUrl(data.checkoutUrl)) {
        setPaymentMsg({
          type: 'error',
          text: 'Endereço de pagamento inválido retornado pelo servidor.',
        });
        return;
      }
      setCheckoutUrl(data.checkoutUrl);
      setPendingSessionId(data.sessionId);
      setPaymentMsg({
        type: 'info',
        text: 'Checkout criado! Clique no botão abaixo para concluir o pagamento no Stripe e depois confirme o acesso.',
      });
    } catch {
      setPaymentMsg({
        type: 'error',
        text: 'Erro de conexão ao gerar o link de pagamento.',
      });
    } finally {
      setCreatingCheckout(false);
    }
  };

  // Handle redirect return from Stripe Checkout (?checkout_session=cs_... or ?checkout_canceled=1)
  useEffect(() => {
    if (handledReturnRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('checkout_session');
    const canceled = params.get('checkout_canceled');
    if (!sessionId && !canceled) return;

    handledReturnRef.current = true;
    params.delete('checkout_session');
    params.delete('checkout_canceled');
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);

    setOpen(true);
    setMode('analysis');

    if (canceled) {
      setPaymentMsg({
        type: 'info',
        text: 'Pagamento cancelado. Você pode tentar novamente quando preferir.',
      });
      return;
    }

    if (sessionId) {
      setPendingSessionId(sessionId);
      const unsubscribe = onAuthStateChanged(auth, () => {
        unsubscribe();
        void verifyCheckoutSession(sessionId);
      });
      return () => unsubscribe();
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      void refreshStatus();
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (open) {
      void refreshStatus();
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, loading, open, mode]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;
    if (mode === 'analysis' && !canUseAnalysis) return;

    setError(null);
    const userMsg: ChatMsg = { id: `u_${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const headers = await buildAuthHeaders();
      const contextSummary =
        mode === 'analysis' && getContextSummary ? getContextSummary() : undefined;

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode,
          module: activeModule,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          contextSummary,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        if (res.status === 403 && data.code === 'PRO_REQUIRED') {
          setProToken('');
          setStatus((prev) => (prev ? { ...prev, hasProAccess: false, reason: null } : prev));
        }
        setError(data.error ?? 'Não foi possível consultar o assistente agora.');
        return;
      }

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, role: 'assistant', text: data.reply as string },
        ]);
      }
    } catch {
      setError('Falha de conexão com o servidor. Verifique sua internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleActivatePro = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = codeInput.trim();
    if (!code || activating) return;
    setActivationMsg(null);
    setActivating(true);
    try {
      const res = await fetch('/api/assistant/activate-pro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.token) {
        setActivationMsg({
          type: 'error',
          text: data.error ?? 'Não foi possível validar o código informado.',
        });
        return;
      }
      setProToken(data.token);
      setCodeInput('');
      setActivationMsg({
        type: 'success',
        text: data.message ?? 'Modo Análise Pro ativado.',
      });
      await refreshStatus(data.token);
    } catch {
      setActivationMsg({
        type: 'error',
        text: 'Erro de comunicação ao validar o código.',
      });
    } finally {
      setActivating(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button (positioned cleanly above footer / bottom bar) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir assistente de IA"
          title="Assistente Visão (IA)"
          className={`fixed right-3 sm:right-4 ${bottomOffsetClass} z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full ${info.accentBg} text-white shadow-lg border border-white/15 hover:brightness-110 transition-all`}
        >
          <Sparkles className={`w-4 h-4 ${info.accentText} shrink-0`} />
          <span className="text-xs font-semibold whitespace-nowrap hidden sm:inline">
            Assistente
          </span>
        </button>
      )}

      {/* Slide-over Chat Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Assistente Visão"
          className={`fixed right-2 sm:right-4 ${bottomOffsetClass} z-50 w-[calc(100vw-16px)] sm:w-[400px] h-[min(580px,76dvh)] bg-white border border-neutral-200 rounded-xl shadow-2xl flex flex-col overflow-hidden`}
        >
          {/* Header */}
          <div className={`${info.accentBg} text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-md bg-white/10 flex items-center justify-center shrink-0">
                <Sparkles className={`w-4 h-4 ${info.accentText}`} />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight truncate">
                  Assistente Visão
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {status?.isPriority ? `${info.name} · Licença Prioritária` : info.name}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  title="Limpar conversa"
                  aria-label="Limpar conversa"
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar assistente"
                className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mode Switcher: Suporte / Análise Pro */}
          <div className="p-2 bg-neutral-100 border-b border-neutral-200 grid grid-cols-2 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('support');
                setError(null);
              }}
              className={`py-1.5 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'support'
                  ? 'bg-white text-neutral-950 font-semibold shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Suporte</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('analysis');
                setError(null);
              }}
              className={`py-1.5 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'analysis'
                  ? 'bg-white text-neutral-950 font-semibold shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {canUseAnalysis ? (
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              )}
              <span>Análise Pro</span>
            </button>
          </div>

          {/* Body: Locked Pro Paywall vs Chat Messages */}
          {mode === 'analysis' && !canUseAnalysis ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-900">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold">Plano Análise Pro</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-neutral-950">
                      {status?.proPriceLabel ?? 'R$ 29,90'}
                    </span>
                    <span className="block text-[10px] text-amber-900/80">
                      {status?.proIntervalLabel ?? ' (acesso 30 dias)'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-amber-950/90 leading-relaxed">
                  Desbloqueie a <strong>Análise de Dados com IA</strong> para gerar resumos executivos, tendências e alertas diretamente sobre os dados carregados na sua tela.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-neutral-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  <span><strong>Empresarial:</strong> leitura automática de KPIs, top categorias e recomendações sobre filtros ativos.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  <span><strong>Jurídico:</strong> alertas de prazos fatais e resumo da carteira de processos por área.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  <span><strong>Contábil:</strong> diagnóstico de obrigações em atraso, fechamentos e honorários por regime.</span>
                </li>
              </ul>

              {/* Stripe Checkout Flow */}
              <div className="border-t border-neutral-200 pt-3.5 space-y-2.5">
                {!checkoutUrl ? (
                  <button
                    type="button"
                    onClick={() => void handleStartCheckout()}
                    disabled={creatingCheckout || (status !== null && !status.stripeConfigured)}
                    className="w-full py-2.5 px-3.5 rounded-md bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>
                      {creatingCheckout
                        ? 'Preparando checkout seguro...'
                        : status?.proBillingMode === 'subscription'
                          ? `Assinar Pro — ${status.proPriceLabel ?? ''}${status.proIntervalLabel ?? ''}`
                          : `Pagar com Stripe — ${status?.proPriceLabel ?? 'R$ 29,90'}`}
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <a
                      href={checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-3.5 rounded-md bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 shrink-0" />
                      <span>Abrir checkout seguro do Stripe</span>
                    </a>
                    {pendingSessionId && (
                      <button
                        type="button"
                        onClick={() => void verifyCheckoutSession(pendingSessionId)}
                        disabled={verifyingPayment}
                        className="w-full py-2 px-3 rounded-md border border-teal-700 text-teal-800 bg-teal-50/70 hover:bg-teal-50 text-xs font-semibold disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 shrink-0 ${verifyingPayment ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {verifyingPayment
                            ? 'Confirmando pagamento...'
                            : 'Já concluí o pagamento — verificar'}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {paymentMsg && (
                  <p
                    className={`text-[11px] leading-snug rounded-md px-2.5 py-1.5 border ${
                      paymentMsg.type === 'success'
                        ? 'bg-teal-50 border-teal-200 text-teal-800'
                        : paymentMsg.type === 'error'
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-700'
                    }`}
                  >
                    {paymentMsg.text}
                  </p>
                )}

                {status !== null && !status.stripeConfigured ? (
                  <p className="text-[11px] text-neutral-500 leading-snug text-center">
                    Pagamento online indisponível no momento.
                  </p>
                ) : (
                  <p className="text-[11px] text-neutral-500 leading-snug text-center">
                    Pagamento processado com segurança pelo Stripe.
                  </p>
                )}
              </div>

              {/* Secondary option: server-verified Pro access code */}
              <details className="border-t border-neutral-200 pt-3">
                <summary className="text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer select-none">
                  Já possui um código de acesso Pro?
                </summary>
                <form onSubmit={handleActivatePro} className="mt-2.5 space-y-2">
                  <div className="flex gap-2">
                    <input
                      id="pro-access-code"
                      type="password"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Digite seu código Pro"
                      className="flex-1 min-w-0 px-3 py-2 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                    />
                    <button
                      type="submit"
                      disabled={activating || !codeInput.trim()}
                      className="px-3.5 py-2 rounded-md bg-neutral-800 text-white text-xs font-semibold hover:bg-neutral-900 disabled:opacity-50 whitespace-nowrap"
                    >
                      {activating ? 'Validando...' : 'Ativar'}
                    </button>
                  </div>
                  {activationMsg && (
                    <p
                      className={`text-[11px] leading-snug ${
                        activationMsg.type === 'success' ? 'text-teal-700' : 'text-red-700'
                      }`}
                    >
                      {activationMsg.text}
                    </p>
                  )}
                </form>
              </details>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-neutral-50/60">
                {messages.length === 0 ? (
                  <div className="space-y-3 pt-2">
                    <div className="bg-white border border-neutral-200 rounded-lg p-3.5 text-xs text-neutral-700 leading-relaxed">
                      {mode === 'support' ? (
                        <>
                          Olá! Posso tirar dúvidas sobre como usar o <strong>{info.name}</strong> — importação de dados, gráficos, prazos, fechamento mensal ou exportação.
                        </>
                      ) : status?.isPriority ? (
                        <>
                          <strong>Licença Prioritária</strong> ativa! Você possui acesso prioritário e aprofundado à análise dos dados carregados agora no <strong>{info.name}</strong>.
                        </>
                      ) : (
                        <>
                          Modo <strong>Análise Pro</strong> ativo! Pergunte sobre os indicadores, tendências, prazos ou obrigações carregados agora no <strong>{info.name}</strong>.
                        </>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-neutral-400 px-1">
                        Sugestões rápidas
                      </div>
                      {(mode === 'support' ? info.supportPrompts : info.analysisPrompts).map(
                        (prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={mode === 'analysis' && activeModule === 'auth'}
                            onClick={() => void sendMessage(prompt)}
                            className="w-full text-left px-3 py-2 text-xs text-neutral-700 bg-white border border-neutral-200 hover:border-amber-500 hover:text-neutral-950 rounded-md transition-colors disabled:opacity-50"
                          >
                            {prompt}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[88%] rounded-lg px-3 py-2 text-xs ${
                            isUser
                              ? `${info.accentBg} text-white`
                              : 'bg-white border border-neutral-200 text-neutral-800'
                          }`}
                        >
                          {renderMessageText(msg.text, isUser)}
                        </div>
                      </div>
                    );
                  })
                )}

                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-neutral-200 rounded-lg px-3 py-2 text-xs text-neutral-500">
                      Pensando...
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 leading-relaxed"
                  >
                    {error}
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Input bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
                className="p-2.5 bg-white border-t border-neutral-200 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                  maxLength={2000}
                  placeholder={
                    mode === 'support'
                      ? 'Pergunte como usar o sistema...'
                      : 'Peça uma análise dos seus dados...'
                  }
                  className="flex-1 min-w-0 px-3 py-2 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Enviar mensagem"
                  className={`p-2 rounded-md ${info.accentBg} text-white hover:brightness-110 disabled:opacity-45 shrink-0`}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
};
