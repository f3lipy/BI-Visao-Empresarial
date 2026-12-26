import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calculator,
  CheckCircle2,
  Eye,
  EyeOff,
  Scale,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import type { AuthMode, AuthSession } from '../types/auth';
import {
  auth,
  googleProvider,
  mapFirebaseAuthError,
  resolveDisplayName,
  syncUserProfile,
  USER_PROFILE_LIMITS,
} from '../firebase';
import {
  authenticateDemoUser,
  DEMO_ACCOUNT_PRESET,
  ensureDemoUserSeeded,
  getPasswordStrength,
  isSeededDemoEmail,
  isValidEmail,
  normalizeEmail,
} from '../utils/authDemo';
import { PWAInstallButton } from './PWAInstallButton';

export type AuthVariant = 'empresarial' | 'juridico' | 'contabil';

interface AuthScreenProps {
  variant?: AuthVariant;
  initialMode?: AuthMode;
  onAuthenticated: (session: AuthSession, notice?: string) => void;
  onOpenEmpresarial?: () => void;
  onOpenJuridico?: () => void;
  onOpenContabil?: () => void;
}

interface VariantVisualConfig {
  name: string;
  bgClass: string;
  iconBgClass: string;
  borderDividerClass: string;
  accentTextClass: string;
  accentLinkClass: string;
  inputFocusClass: string;
  primaryBtnClass: string;
  demoHoverClass: string;
  headline: string;
  description: string;
  bullets: string[];
  loginSubtitle: string;
  registerSubtitle: string;
  emailPlaceholder: string;
  illustrationLabel: string;
}

const VARIANT_CONFIG: Record<AuthVariant, VariantVisualConfig> = {
  empresarial: {
    name: 'BI Visão Empresarial',
    bgClass: 'bg-[#0F172A]',
    iconBgClass: 'bg-amber-600',
    borderDividerClass: 'border-slate-800',
    accentTextClass: 'text-amber-300',
    accentLinkClass: 'text-amber-700 hover:text-amber-900',
    inputFocusClass: 'focus:border-amber-600 focus:ring-amber-600/30',
    primaryBtnClass: 'bg-amber-600 hover:bg-amber-700',
    demoHoverClass: 'hover:border-amber-600 hover:text-amber-900',
    headline: 'Decisões guiadas por dados, em um único painel.',
    description:
      'Explore relatórios interativos, modele relacionamentos entre tabelas e transforme planilhas em indicadores executivos diretamente no navegador.',
    bullets: [
      'Filtragem cruzada entre gráficos, KPIs e tabelas',
      'Esquema estrela visual com colunas calculadas',
      'Importação de arquivos CSV, TSV, JSON e planilhas',
    ],
    loginSubtitle: 'Entre com sua conta Google, seu e-mail cadastrado ou a conta de demonstração.',
    registerSubtitle: 'Cadastre sua conta para acessar o BI Visão Empresarial.',
    emailPlaceholder: 'nome@empresa.com.br',
    illustrationLabel: 'Ilustração de gráfico de colunas e tendência',
  },
  juridico: {
    name: 'BI Visão Jurídica',
    bgClass: 'bg-[#1f242e]',
    iconBgClass: 'bg-amber-600',
    borderDividerClass: 'border-slate-700/80',
    accentTextClass: 'text-amber-300',
    accentLinkClass: 'text-amber-700 hover:text-amber-900',
    inputFocusClass: 'focus:border-amber-600 focus:ring-amber-600/30',
    primaryBtnClass: 'bg-amber-600 hover:bg-amber-700',
    demoHoverClass: 'hover:border-amber-600 hover:text-amber-900',
    headline: 'Prazos, audiências e processos sob controle.',
    description:
      'Acompanhe sua carteira jurídica com agenda integrada, contagem automática de prazos em dias úteis e histórico completo de andamentos por número CNJ.',
    bullets: [
      'Calculadora de prazos em dias úteis e corridos',
      'Gestão de processos com linha do tempo de andamentos',
      'Cadastro de clientes PF/PJ e exportação em CSV/JSON',
    ],
    loginSubtitle: 'Acesse seu escritório com Google, e-mail cadastrado ou conta de demonstração.',
    registerSubtitle: 'Cadastre sua conta para iniciar seu escritório no BI Visão Jurídica.',
    emailPlaceholder: 'advogado@escritorio.adv.br',
    illustrationLabel: 'Ilustração de cronograma de prazos e carteira jurídica',
  },
  contabil: {
    name: 'BI Visão Contábil',
    bgClass: 'bg-[#132322]',
    iconBgClass: 'bg-teal-700',
    borderDividerClass: 'border-teal-900/70',
    accentTextClass: 'text-teal-300',
    accentLinkClass: 'text-teal-700 hover:text-teal-900',
    inputFocusClass: 'focus:border-teal-700 focus:ring-teal-700/30',
    primaryBtnClass: 'bg-teal-700 hover:bg-teal-800',
    demoHoverClass: 'hover:border-teal-700 hover:text-teal-900',
    headline: 'Obrigações, fechamentos e honorários em dia.',
    description:
      'Centralize entregas fiscais, acompanhe o fechamento mensal de cada empresa e analise honorários e despesas por regime tributário em tempo real.',
    bullets: [
      'Obrigações fiscais com simulador tributário rápido',
      'Checklist mensal de fechamento em 6 etapas por cliente',
      'Controle financeiro por regime e exportação CSV/JSON',
    ],
    loginSubtitle: 'Acesse seu escritório contábil com Google, e-mail ou conta de demonstração.',
    registerSubtitle: 'Cadastre sua conta para iniciar sua carteira no BI Visão Contábil.',
    emailPlaceholder: 'contador@escritorio.cnt.br',
    illustrationLabel: 'Ilustração de fechamento mensal e composição por regime tributário',
  },
};

const GoogleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.61H1.27a12 12 0 0 0 0 10.78l4-3.11Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.43-3.43A11.95 11.95 0 0 0 12 0 12 12 0 0 0 1.27 6.61l4 3.11C6.22 6.87 8.87 4.76 12 4.76Z"
    />
  </svg>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({
  variant = 'empresarial',
  initialMode = 'login',
  onAuthenticated,
  onOpenEmpresarial,
  onOpenJuridico,
  onOpenContabil,
}) => {
  const theme = VARIANT_CONFIG[variant];
  const BrandIcon =
    variant === 'juridico' ? Scale : variant === 'contabil' ? Calculator : BarChart3;
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state (real Firebase account, no role selection)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Recovery state (real Firebase reset email)
  const [recEmail, setRecEmail] = useState('');

  useEffect(() => {
    void ensureDemoUserSeeded();
  }, []);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const busy = isSubmitting || isGoogleSubmitting;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setSuccess(null);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccess(null);
    setIsGoogleSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const displayName = resolveDisplayName(user);
      await syncUserProfile(user, displayName).catch((err) => {
        console.error('Erro ao sincronizar perfil Google:', err);
      });
      onAuthenticated(
        {
          userId: user.uid,
          name: displayName,
          email: user.email ?? '',
          roleLabel: 'Conta Google',
          signedInAt: new Date().toISOString(),
          provider: 'google.com',
          emailVerified: user.emailVerified,
          photoURL: user.photoURL ?? undefined,
          isSeededDemo: false,
        },
        `Bem-vindo(a), ${displayName}.`
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const normalized = normalizeEmail(loginEmail);
    if (!isValidEmail(normalized)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }
    if (!loginPassword) {
      setError('Digite sua senha.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSeededDemoEmail(normalized)) {
        const res = await authenticateDemoUser(normalized, loginPassword);
        if (res.error || !res.session) {
          setError(res.error ?? 'Não foi possível entrar na conta de demonstração.');
          return;
        }
        onAuthenticated(res.session, `Bem-vindo(a), ${res.session.name}.`);
        return;
      }

      const cred = await signInWithEmailAndPassword(auth, normalized, loginPassword);
      const user = cred.user;
      const displayName = resolveDisplayName(user);
      if (user.emailVerified) {
        await syncUserProfile(user, displayName).catch((err) => {
          console.error('Erro ao sincronizar perfil:', err);
        });
      }
      onAuthenticated(
        {
          userId: user.uid,
          name: displayName,
          email: user.email ?? normalized,
          roleLabel: user.emailVerified ? 'Conta verificada' : 'Verificação pendente',
          signedInAt: new Date().toISOString(),
          provider: 'password',
          emailVerified: user.emailVerified,
          photoURL: user.photoURL ?? undefined,
          isSeededDemo: false,
        },
        `Bem-vindo(a), ${displayName}.`
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUseDemoPreset = () => {
    setLoginEmail(DEMO_ACCOUNT_PRESET.email);
    setLoginPassword(DEMO_ACCOUNT_PRESET.password);
    setError(null);
    setSuccess(null);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const name = regName.trim();
    const email = normalizeEmail(regEmail);

    if (name.length < 3 || name.length > USER_PROFILE_LIMITS.DISPLAY_NAME_MAX) {
      setError(
        `Informe seu nome completo (entre 3 e ${USER_PROFILE_LIMITS.DISPLAY_NAME_MAX} caracteres).`
      );
      return;
    }
    if (!isValidEmail(email)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }
    if (isSeededDemoEmail(email)) {
      setError('Este e-mail é reservado para a conta de demonstração. Use seu e-mail real.');
      return;
    }
    if (regPassword.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('As senhas não coincidem.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, regPassword);
      const user = cred.user;
      await updateProfile(user, { displayName: name });
      let verificationSent = false;
      try {
        await sendEmailVerification(user);
        verificationSent = true;
      } catch (verifyErr) {
        console.warn('Não foi possível enviar verificação de e-mail agora:', verifyErr);
      }

      onAuthenticated(
        {
          userId: user.uid,
          name,
          email: user.email ?? email,
          roleLabel: 'Verificação pendente',
          signedInAt: new Date().toISOString(),
          provider: 'password',
          emailVerified: user.emailVerified,
          isSeededDemo: false,
        },
        verificationSent
          ? 'Conta criada com sucesso. Enviamos um link de confirmação para o seu e-mail.'
          : `Conta criada com sucesso. Bem-vindo(a), ${name}.`
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const normalized = normalizeEmail(recEmail);
    if (!isValidEmail(normalized)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }
    if (isSeededDemoEmail(normalized)) {
      setError(
        'Não é permitido recuperar ou alterar a senha da conta de demonstração.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, normalized);
      setSuccess(
        'Se existir uma conta cadastrada com este e-mail, enviamos um link para redefinir sua senha. Verifique também a caixa de spam.'
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const regStrength = getPasswordStrength(regPassword);

  const renderStrengthMeter = (strength: { level: 0 | 1 | 2 | 3; label: string }) => {
    if (strength.level === 0) return null;
    const barColor =
      strength.level === 1
        ? 'bg-red-500'
        : strength.level === 2
        ? 'bg-amber-500'
        : 'bg-teal-600';
    const textColor =
      strength.level === 1
        ? 'text-red-700'
        : strength.level === 2
        ? 'text-amber-800'
        : 'text-teal-800';

    return (
      <div className="mt-1.5 flex items-center gap-2">
        <div className="flex-1 flex gap-1">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1 flex-1 rounded-sm transition-colors ${
                step <= strength.level ? barColor : 'bg-neutral-200'
              }`}
            />
          ))}
        </div>
        <span className={`text-[11px] font-medium shrink-0 ${textColor}`}>
          Força: {strength.label}
        </span>
      </div>
    );
  };

  const renderGoogleButton = (label: string) => (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={busy}
      className="w-full py-2.5 px-4 text-sm font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 hover:border-neutral-400 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50"
    >
      <GoogleIcon />
      <span>{isGoogleSubmitting ? 'Conectando...' : label}</span>
    </button>
  );

  return (
    <div className={`min-h-dvh w-full flex flex-col ${theme.bgClass} text-white`}>
      {/* Top-Right PWA Install Action */}
      <div className="w-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-14 pt-4 flex items-center justify-end shrink-0">
        <PWAInstallButton
          variant="footer"
          className="border-white/15 bg-white/5 hover:bg-white/10"
        />
      </div>

      <div className="flex-1 w-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-14 pt-4 pb-8 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Executive Brand Showcase */}
        <aside className="md:col-span-6 flex flex-col justify-center">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className={`w-8 h-8 rounded ${theme.iconBgClass} text-white flex items-center justify-center shrink-0`}
              >
                <BrandIcon className="w-4 h-4 stroke-[2.2]" />
              </span>
              <span className="font-display font-bold text-lg tracking-tight whitespace-nowrap">
                {theme.name}
              </span>
            </div>

            <h1 className="font-display font-semibold text-3xl xl:text-[34px] leading-tight tracking-tight mt-10 max-w-md [text-wrap:balance]">
              {theme.headline}
            </h1>
            <p className="text-sm text-slate-300 mt-4 leading-relaxed max-w-md">
              {theme.description}
            </p>

            {/* Domain-Specific Geometric Analytical Illustration */}
            <div className={`mt-10 pt-8 border-t ${theme.borderDividerClass} max-w-sm`}>
              {variant === 'juridico' ? (
                <svg
                  viewBox="0 0 320 116"
                  className="w-full h-auto"
                  role="img"
                  aria-label={theme.illustrationLabel}
                >
                  <line x1="16" y1="22" x2="304" y2="22" stroke="#334155" strokeWidth="1" />
                  <line x1="16" y1="54" x2="304" y2="54" stroke="#334155" strokeWidth="1" />
                  <line x1="16" y1="86" x2="304" y2="86" stroke="#334155" strokeWidth="1" />
                  <rect x="16" y="16" width="128" height="12" rx="3" fill="#475569" />
                  <rect x="150" y="16" width="64" height="12" rx="3" fill="#D97706" />
                  <rect x="52" y="48" width="154" height="12" rx="3" fill="#334155" />
                  <rect x="212" y="48" width="72" height="12" rx="3" fill="#F59E0B" />
                  <rect x="28" y="80" width="96" height="12" rx="3" fill="#0F766E" />
                  <rect x="130" y="80" width="110" height="12" rx="3" fill="#475569" />
                  <line x1="256" y1="8" x2="256" y2="104" stroke="#FDE68A" strokeWidth="1.5" strokeDasharray="4 4" />
                  <circle cx="256" cy="22" r="4" fill="#1f242e" stroke="#FDE68A" strokeWidth="1.8" />
                  <circle cx="256" cy="54" r="4" fill="#1f242e" stroke="#FDE68A" strokeWidth="1.8" />
                  <circle cx="256" cy="86" r="4" fill="#1f242e" stroke="#FDE68A" strokeWidth="1.8" />
                </svg>
              ) : variant === 'contabil' ? (
                <svg
                  viewBox="0 0 320 116"
                  className="w-full h-auto"
                  role="img"
                  aria-label={theme.illustrationLabel}
                >
                  <line x1="0" y1="98" x2="320" y2="98" stroke="#1f403e" strokeWidth="1" />
                  <line x1="0" y1="62" x2="320" y2="62" stroke="#1b3432" strokeWidth="1" strokeDasharray="4 4" />
                  <line x1="0" y1="26" x2="320" y2="26" stroke="#1b3432" strokeWidth="1" strokeDasharray="4 4" />
                  {[
                    { x: 16, h1: 30, h2: 18 },
                    { x: 64, h1: 38, h2: 20 },
                    { x: 112, h1: 34, h2: 24 },
                    { x: 160, h1: 46, h2: 22 },
                    { x: 208, h1: 48, h2: 26 },
                    { x: 256, h1: 56, h2: 28 },
                  ].map((b) => (
                    <g key={b.x}>
                      <rect x={b.x} y={98 - b.h1} width="34" height={b.h1} rx="2" fill="#0F766E" />
                      <rect x={b.x} y={98 - b.h1 - b.h2 - 2} width="34" height={b.h2} rx="2" fill="#2DD4BF" />
                    </g>
                  ))}
                  <path
                    d="M 33 46 L 81 36 L 129 34 L 177 24 L 225 18 L 273 10"
                    fill="none"
                    stroke="#99F6E4"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 320 116"
                  className="w-full h-auto"
                  role="img"
                  aria-label={theme.illustrationLabel}
                >
                  <line x1="0" y1="98" x2="320" y2="98" stroke="#334155" strokeWidth="1" />
                  <line x1="0" y1="64" x2="320" y2="64" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />
                  <line x1="0" y1="30" x2="320" y2="30" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />
                  {[
                    { x: 12, h: 36, fill: '#334155' },
                    { x: 56, h: 48, fill: '#334155' },
                    { x: 100, h: 42, fill: '#475569' },
                    { x: 144, h: 62, fill: '#475569' },
                    { x: 188, h: 55, fill: '#0F766E' },
                    { x: 232, h: 74, fill: '#D97706' },
                    { x: 276, h: 86, fill: '#F59E0B' },
                  ].map((b) => (
                    <rect
                      key={b.x}
                      x={b.x}
                      y={98 - b.h}
                      width="30"
                      height={b.h}
                      rx="2"
                      fill={b.fill}
                    />
                  ))}
                  <path
                    d="M 27 56 L 71 45 L 115 50 L 159 32 L 203 38 L 247 20 L 291 9"
                    fill="none"
                    stroke="#FDE68A"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {[
                    [27, 56],
                    [71, 45],
                    [115, 50],
                    [159, 32],
                    [203, 38],
                    [247, 20],
                    [291, 9],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="3" fill="#0F172A" stroke="#FDE68A" strokeWidth="1.5" />
                  ))}
                </svg>
              )}
            </div>

            <ul className="mt-8 space-y-2.5 text-sm text-slate-300">
              {theme.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </div>

          <p className={`mt-8 pt-5 border-t ${theme.borderDividerClass} text-xs text-slate-400 leading-relaxed max-w-md`}>
            Crie sua conta com e-mail ou entre com Google para acesso completo ao sistema. A conta de demonstração possui senha fixa.
          </p>
        </aside>

        {/* Right Authentication Form Panel */}
        <main className="md:col-span-6 flex items-center justify-center md:justify-end">
          <div className="w-full max-w-[448px] bg-white text-neutral-900 border border-slate-700/40 rounded-lg p-6 sm:p-7 shadow-xl">
            {/* Segmented Mode Tabs */}
            <div
              role="tablist"
              aria-label="Acesso à conta"
              className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-md mb-6"
            >
              {[
                { id: 'login' as AuthMode, label: 'Entrar' },
                { id: 'register' as AuthMode, label: 'Criar conta' },
                { id: 'recover' as AuthMode, label: 'Recuperar' },
              ].map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(tab.id)}
                    className={`py-2 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-neutral-950 font-semibold shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Feedback Notices */}
            {error && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mb-4 px-3.5 py-2.5 rounded-md bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-start gap-2 leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {/* MODE 1: LOGIN */}
            {mode === 'login' && (
              <>
                <div className="mb-5">
                  <h2 className="font-display text-xl font-semibold text-neutral-950">
                    Acessar painel
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    {theme.loginSubtitle}
                  </p>
                </div>

                {renderGoogleButton('Entrar com Google')}

                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-neutral-200" />
                  <span className="text-[11px] font-medium text-neutral-400">ou</span>
                  <span className="h-px flex-1 bg-neutral-200" />
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      E-mail
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder={theme.emailPlaceholder}
                      className={`w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-medium text-neutral-700"
                      >
                        Senha
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setRecEmail(loginEmail);
                          switchMode('recover');
                        }}
                        className={`text-xs font-medium ${theme.accentLinkClass} whitespace-nowrap`}
                      >
                        Esqueci minha senha
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Digite sua senha"
                        className={`w-full pl-3 pr-10 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full py-2.5 px-4 text-sm font-semibold rounded-md ${theme.primaryBtnClass} text-white transition-colors disabled:opacity-50`}
                  >
                    {isSubmitting ? 'Entrando...' : 'Entrar'}
                  </button>
                </form>

                {/* Single Fixed Demo Account Reference */}
                <div className="mt-6 pt-5 border-t border-neutral-200">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold text-neutral-800">
                      Conta de demonstração
                    </span>
                    <span className="text-[11px] text-neutral-400 whitespace-nowrap">
                      Senha fixa
                    </span>
                  </div>

                  <div className="border border-neutral-200 rounded-md px-3 py-2.5 flex items-center justify-between gap-3 bg-neutral-50/70">
                    <div className="min-w-0">
                      <div className="text-xs text-neutral-800 truncate">
                        <span className="font-semibold">{DEMO_ACCOUNT_PRESET.role}</span>
                        <span className="mx-1.5 text-neutral-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-neutral-500">{DEMO_ACCOUNT_PRESET.name}</span>
                      </div>
                      <div className="font-mono text-[11px] text-neutral-600 truncate mt-0.5 tabular-nums">
                        {DEMO_ACCOUNT_PRESET.email} ·{' '}
                        <strong className="text-neutral-900">{DEMO_ACCOUNT_PRESET.password}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleUseDemoPreset}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded border border-neutral-200 bg-white text-neutral-700 ${theme.demoHoverClass} transition-colors whitespace-nowrap shrink-0`}
                    >
                      Preencher
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* MODE 2: CREATE REAL ACCOUNT */}
            {mode === 'register' && (
              <>
                <div className="mb-5">
                  <h2 className="font-display text-xl font-semibold text-neutral-950">
                    Criar conta
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    {theme.registerSubtitle}
                  </p>
                </div>

                {renderGoogleButton('Continuar com Google')}

                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-neutral-200" />
                  <span className="text-[11px] font-medium text-neutral-400">ou</span>
                  <span className="h-px flex-1 bg-neutral-200" />
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Nome completo
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={USER_PROFILE_LIMITS.DISPLAY_NAME_MAX}
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ex.: Ana Beatriz Oliveira"
                      className={`w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      E-mail
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={USER_PROFILE_LIMITS.EMAIL_MAX}
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder={theme.emailPlaceholder}
                      className={`w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Mínimo de 6 caracteres"
                        className={`w-full pl-3 pr-10 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-label={showRegPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5"
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {renderStrengthMeter(regStrength)}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Confirmar senha
                    </label>
                    <input
                      id="reg-confirm"
                      type={showRegPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="Repita a senha"
                      className={`w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full py-2.5 px-4 mt-1 text-sm font-semibold rounded-md ${theme.primaryBtnClass} text-white transition-colors disabled:opacity-50`}
                  >
                    {isSubmitting ? 'Criando conta...' : 'Criar conta'}
                  </button>
                </form>

                <p className="mt-5 text-center text-xs text-neutral-500">
                  Já possui acesso?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`font-semibold ${theme.accentLinkClass}`}
                  >
                    Voltar para entrar
                  </button>
                </p>
              </>
            )}

            {/* MODE 3: PASSWORD RECOVERY */}
            {mode === 'recover' && (
              <>
                <div className="mb-5">
                  <h2 className="font-display text-xl font-semibold text-neutral-950">
                    Recuperar senha
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    Informe seu e-mail cadastrado para receber o link de redefinição.
                  </p>
                </div>

                <form onSubmit={handleRequestReset} className="space-y-4">
                  <div>
                    <label
                      htmlFor="rec-email"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      E-mail cadastrado
                    </label>
                    <input
                      id="rec-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={USER_PROFILE_LIMITS.EMAIL_MAX}
                      value={recEmail}
                      onChange={(e) => setRecEmail(e.target.value)}
                      placeholder={theme.emailPlaceholder}
                      className={`w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:ring-1 ${theme.inputFocusClass}`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full py-2.5 px-4 text-sm font-semibold rounded-md ${theme.primaryBtnClass} text-white transition-colors disabled:opacity-50`}
                  >
                    {isSubmitting ? 'Enviando link...' : 'Enviar link de recuperação'}
                  </button>
                </form>

                <div className="mt-5 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-950"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Voltar para entrar
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className={`w-full border-t ${theme.borderDividerClass} px-6 py-4 shrink-0`}>
        <div className="max-w-[1320px] mx-auto grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-2.5 text-center">
          <div className="flex justify-center md:justify-start">
            {variant === 'empresarial' ? (
              <button
                type="button"
                onClick={onOpenJuridico}
                title="Abrir o sistema BI Visão Jurídica"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-700 bg-slate-800/70 hover:bg-slate-800 hover:border-amber-500/60 text-xs font-medium text-slate-200 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>BI Visão Jurídica</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenEmpresarial}
                title="Voltar ao sistema BI Visão Empresarial"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 hover:border-amber-400/60 text-xs font-medium text-slate-200 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                <span>BI Visão Empresarial</span>
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 tracking-wide">
            Desenvolvido por // F3LIPY // Contato: F3LIPY@PROTON.ME
          </p>
          <div className="flex justify-center md:justify-end">
            {variant === 'contabil' ? (
              <button
                type="button"
                onClick={onOpenJuridico}
                title="Abrir o sistema BI Visão Jurídica"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 hover:border-amber-400/60 text-xs font-medium text-slate-200 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>BI Visão Jurídica</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenContabil}
                title="Abrir o sistema BI Visão Contábil"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-700 bg-slate-800/70 hover:bg-slate-800 hover:border-teal-500/60 text-xs font-medium text-slate-200 hover:text-teal-300 transition-colors whitespace-nowrap"
              >
                <Calculator className="w-3.5 h-3.5 shrink-0" />
                <span>BI Visão Contábil</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
