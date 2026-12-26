import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calculator,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  LogIn,
  LogOut,
  Scale,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type { AuthMode, AuthSession } from '../types/auth';
import type {
  AccountantProfile,
  AccountingClient,
  ClosingChecklist,
  ContabilView,
  ContabilWorkspace,
  FinancialEntry,
  TaxObligation,
} from './types';
import { createBlankContabilWorkspace, createDemoContabilWorkspace } from './data';
import { ContabilOverview } from './ContabilOverview';
import { ContabilObligations } from './ContabilObligations';
import { ContabilClosing } from './ContabilClosing';
import { ContabilCashflow } from './ContabilCashflow';
import { ContabilClients } from './ContabilClients';
import { ContabilProfile } from './ContabilProfile';
import { buildContabilSummary } from '../utils/assistantContext';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface ContabilAppProps {
  session: AuthSession | null;
  isDemo: boolean;
  onBackToEmpresarial: () => void;
  onOpenJuridico: () => void;
  onRequestAuth: (mode?: AuthMode) => void;
  onSignOut?: () => void;
  onRegisterContextProvider?: (provider: () => string) => void;
}

function getContabilStorageKey(userId: string): string {
  return `bi_visao_contabil_user_${userId}_v1`;
}

function isValidContabilWorkspace(parsed: unknown): parsed is ContabilWorkspace {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as ContabilWorkspace;
  return (
    Boolean(candidate.profile) &&
    Array.isArray(candidate.clients) &&
    Array.isArray(candidate.obligations) &&
    Array.isArray(candidate.closings) &&
    Array.isArray(candidate.entries)
  );
}

function loadContabilWorkspace(
  session: AuthSession | null,
  isDemo: boolean
): ContabilWorkspace {
  if (!session || isDemo) {
    return createDemoContabilWorkspace();
  }
  try {
    const raw = localStorage.getItem(getContabilStorageKey(session.userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidContabilWorkspace(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors and fall back cleanly
  }
  return createBlankContabilWorkspace({
    name: session.name,
    email: session.email,
  });
}

const VIEW_META: Record<ContabilView, { label: string; shortLabel: string }> = {
  overview: { label: 'Visão geral', shortLabel: 'Início' },
  obligations: { label: 'Obrigações', shortLabel: 'Obrigações' },
  closing: { label: 'Fechamento', shortLabel: 'Fechamento' },
  cashflow: { label: 'Financeiro', shortLabel: 'Caixa' },
  clients: { label: 'Empresas', shortLabel: 'Empresas' },
  profile: { label: 'Escritório', shortLabel: 'Escritório' },
};

const NAV_ITEMS: {
  id: ContabilView;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'obligations', icon: FileSpreadsheet },
  { id: 'closing', icon: ClipboardCheck },
  { id: 'cashflow', icon: Wallet },
  { id: 'clients', icon: Users },
  { id: 'profile', icon: Building2 },
];

export const ContabilApp: React.FC<ContabilAppProps> = ({
  session,
  isDemo,
  onBackToEmpresarial,
  onOpenJuridico,
  onRequestAuth,
  onSignOut,
  onRegisterContextProvider,
}) => {
  const effectiveDemo = !session || isDemo;
  const ownerKey = session ? `${session.userId}:${isDemo ? 'demo' : 'real'}` : 'guest:demo';

  const [workspaceOwnerKey, setWorkspaceOwnerKey] = useState<string>(ownerKey);
  const [workspace, setWorkspace] = useState<ContabilWorkspace>(() =>
    loadContabilWorkspace(session, isDemo)
  );
  const [activeView, setActiveView] = useState<ContabilView>('overview');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (onRegisterContextProvider) {
      onRegisterContextProvider(() => buildContabilSummary(workspace));
    }
  }, [workspace, onRegisterContextProvider]);

  useEffect(() => {
    if (workspaceOwnerKey === ownerKey) return;
    setWorkspace(loadContabilWorkspace(session, isDemo));
    setWorkspaceOwnerKey(ownerKey);
    setActiveView('overview');
  }, [ownerKey, workspaceOwnerKey, session, isDemo]);

  // Persist strictly for real authenticated accounts (never demo/guest)
  useEffect(() => {
    if (!session || isDemo || workspaceOwnerKey !== ownerKey) return;
    try {
      localStorage.setItem(getContabilStorageKey(session.userId), JSON.stringify(workspace));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [workspace, session, isDemo, workspaceOwnerKey, ownerKey]);

  const showNotice = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  // Obligations CRUD
  const handleSaveObligation = (item: TaxObligation) => {
    setWorkspace((prev) => {
      const exists = prev.obligations.some((o) => o.id === item.id);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        obligations: exists
          ? prev.obligations.map((o) => (o.id === item.id ? item : o))
          : [item, ...prev.obligations],
      };
    });
    showNotice('Obrigação fiscal salva.');
  };

  const handleToggleObligation = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      obligations: prev.obligations.map((o) =>
        o.id === id
          ? {
              ...o,
              status: o.status === 'Transmitida' ? 'Pendente' : 'Transmitida',
              updatedAt: new Date().toISOString(),
            }
          : o
      ),
    }));
  };

  const handleDeleteObligation = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      obligations: prev.obligations.filter((o) => o.id !== id),
    }));
    showNotice('Obrigação removida.');
  };

  // Closing CRUD
  const handleToggleClosingStep = (closingId: string, key: keyof ClosingChecklist) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      closings: prev.closings.map((cl) =>
        cl.id === closingId
          ? {
              ...cl,
              checklist: { ...cl.checklist, [key]: !cl.checklist[key] },
              updatedAt: new Date().toISOString(),
            }
          : cl
      ),
    }));
  };

  const handleGenerateClosings = (competence: string) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => {
      const existingIds = new Set(
        prev.closings.filter((cl) => cl.competence === competence).map((cl) => cl.clientId)
      );
      const toAdd = prev.clients
        .filter(
          (c) => (c.status === 'Ativo' || c.status === 'Implantação') && !existingIds.has(c.id)
        )
        .map((c, idx) => ({
          id: `cl_${Date.now()}_${idx}`,
          competence,
          clientId: c.id,
          checklist: {
            conciliacao: false,
            balancete: false,
            folha: false,
            apuracaoFiscal: false,
            dre: false,
            enviadoCliente: false,
          },
          updatedAt: now,
        }));
      if (toAdd.length === 0) return prev;
      return {
        ...prev,
        updatedAt: now,
        closings: [...toAdd, ...prev.closings],
      };
    });
    showNotice('Checklist mensal gerado para as empresas ativas.');
  };

  const handleDeleteClosing = (closingId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      closings: prev.closings.filter((cl) => cl.id !== closingId),
    }));
    showNotice('Fechamento removido.');
  };

  const handleUpdateClosingNotes = (closingId: string, notes: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      closings: prev.closings.map((cl) =>
        cl.id === closingId
          ? { ...cl, notes: notes || undefined, updatedAt: new Date().toISOString() }
          : cl
      ),
    }));
    showNotice('Observação salva.');
  };

  // Financial Entries CRUD
  const handleSaveEntry = (entry: FinancialEntry) => {
    setWorkspace((prev) => {
      const exists = prev.entries.some((e) => e.id === entry.id);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        entries: exists
          ? prev.entries.map((e) => (e.id === entry.id ? entry : e))
          : [entry, ...prev.entries],
      };
    });
    showNotice('Lançamento salvo.');
  };

  const handleToggleEntryPaid = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      entries: prev.entries.map((e) =>
        e.id === id
          ? {
              ...e,
              status: e.status === 'Pago' ? 'Pendente' : 'Pago',
              updatedAt: new Date().toISOString(),
            }
          : e
      ),
    }));
  };

  const handleDeleteEntry = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      entries: prev.entries.filter((e) => e.id !== id),
    }));
    showNotice('Lançamento removido.');
  };

  // Clients CRUD
  const handleSaveClient = (item: AccountingClient, isNew: boolean) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      clients: isNew
        ? [item, ...prev.clients]
        : prev.clients.map((c) => (c.id === item.id ? item : c)),
    }));
    showNotice(isNew ? 'Empresa cadastrada.' : 'Empresa atualizada.');
  };

  const handleDeleteClient = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      clients: prev.clients.filter((c) => c.id !== id),
      obligations: prev.obligations.map((o) =>
        o.clientId === id ? { ...o, clientId: undefined } : o
      ),
      closings: prev.closings.filter((cl) => cl.clientId !== id),
      entries: prev.entries.map((e) =>
        e.clientId === id ? { ...e, clientId: undefined } : e
      ),
    }));
    showNotice('Empresa removida.');
  };

  const handleSaveProfile = (profile: AccountantProfile) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      profile,
    }));
    showNotice('Perfil do escritório atualizado.');
  };

  const handleResetWorkspace = () => {
    if (effectiveDemo) {
      setWorkspace(createDemoContabilWorkspace());
      showNotice('Dados de demonstração restaurados.');
    } else if (session) {
      setWorkspace(
        createBlankContabilWorkspace({
          name: session.name,
          email: session.email,
        })
      );
      showNotice('Módulo contábil reiniciado em branco.');
    }
  };

  const userInitials = session
    ? session.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    : '';

  return (
    <div
      className="min-h-dvh w-full flex flex-col bg-[#F8FAFC] text-neutral-900"
      onClick={() => {
        if (showAccountMenu) setShowAccountMenu(false);
      }}
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-14 bg-[#132322] text-white border-b border-teal-950 px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-md bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4 stroke-[2.2]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display font-bold text-sm sm:text-[15px] tracking-tight whitespace-nowrap truncate">
                BI Visão Contábil
              </span>
              <span className="hidden sm:inline text-teal-700" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline text-xs font-medium text-teal-300 truncate">
                {VIEW_META[activeView].label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('profile')}
            title="Configurações do escritório"
            aria-label="Escritório"
            className={`md:hidden p-2 rounded-md transition-colors ${
              activeView === 'profile'
                ? 'bg-teal-900 text-teal-300'
                : 'text-slate-300 hover:text-white hover:bg-teal-950'
            }`}
          >
            <Building2 className="w-4 h-4" />
          </button>

          <PWAInstallButton
            variant="header"
            className="border-teal-800/80 bg-teal-950/60 hover:bg-teal-900/70 text-teal-200"
          />

          <button
            type="button"
            onClick={onBackToEmpresarial}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border border-teal-800/80 bg-teal-950/60 hover:bg-teal-900/70 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">BI Empresarial</span>
            <span className="sm:hidden">BI</span>
          </button>

          {session ? (
            <div className="relative pl-1.5 border-l border-teal-900">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAccountMenu((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={showAccountMenu}
                title={session.name}
                className="w-8 h-8 rounded-md bg-teal-600/25 border border-teal-500/40 text-teal-100 text-[11px] font-semibold font-display flex items-center justify-center hover:bg-teal-600/35 transition-colors overflow-hidden"
              >
                {session.photoURL ? (
                  <img
                    src={session.photoURL}
                    alt={session.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userInitials || 'U'
                )}
              </button>
              {showAccountMenu && (
                <div
                  role="menu"
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 mt-2 w-60 bg-white text-neutral-900 border border-neutral-200 rounded-md shadow-xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2.5 border-b border-neutral-100">
                    <div className="text-xs font-semibold truncate">{session.name}</div>
                    <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                      {session.email}
                    </div>
                    {isDemo && (
                      <div className="text-[11px] text-teal-800 font-medium mt-1">
                        Modo demonstração · não salva
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false);
                      setActiveView('profile');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                  >
                    <Building2 className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Escritório e exportação</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false);
                      onOpenJuridico();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                  >
                    <Scale className="w-3.5 h-3.5 text-amber-700" />
                    <span>Ir para BI Visão Jurídica</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false);
                      onBackToEmpresarial();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-teal-700" />
                    <span>Ir para BI Visão Empresarial</span>
                  </button>
                  {onSignOut && (
                    <>
                      <div className="my-1 border-t border-neutral-100" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowAccountMenu(false);
                          onSignOut();
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs text-red-700 hover:bg-red-50 flex items-center gap-2 font-medium"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sair da conta</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onRequestAuth('login')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Entrar</span>
            </button>
          )}
        </div>
      </header>

      {/* Demo Banner */}
      {effectiveDemo && (
        <div className="bg-teal-50 border-b border-teal-200 px-3 sm:px-5 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-teal-950">
          <p className="leading-snug">
            <strong>Modo demonstração</strong> · Os dados exibidos são fictícios e{' '}
            <strong className="font-semibold">alterações não são salvas</strong> ao sair.
          </p>
          {!session && (
            <button
              type="button"
              onClick={() => onRequestAuth('register')}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded border border-teal-400 bg-white text-teal-900 hover:bg-teal-100 font-semibold whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Criar conta para salvar</span>
            </button>
          )}
        </div>
      )}

      {/* Body Layout */}
      <div className="flex-1 flex flex-col md:flex-row min-w-0">
        {/* Desktop / Tablet Sidebar */}
        <aside className="hidden md:flex w-[200px] lg:w-[220px] bg-[#132322] text-slate-300 flex-col shrink-0 border-r border-teal-950">
          <nav aria-label="Navegação contábil" className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map(({ id, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-teal-600/20 text-teal-200 border border-teal-500/40 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-teal-950/70 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{VIEW_META[id].label}</span>
                </button>
              );
            })}
          </nav>

          {/* Bottom-left switchers */}
          <div className="p-3 border-t border-teal-950 space-y-1.5">
            <button
              type="button"
              onClick={onOpenJuridico}
              title="Abrir BI Visão Jurídica"
              className="w-full px-3 py-2 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-300 hover:text-amber-300 hover:bg-teal-950/70 border border-transparent transition-colors"
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span className="truncate">BI Jurídico</span>
            </button>
            <button
              type="button"
              onClick={onBackToEmpresarial}
              title="Voltar para BI Visão Empresarial"
              className="w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-200 bg-teal-950/80 hover:bg-teal-900/80 border border-teal-800/80 transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Empresarial</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-8">
          <div className="max-w-[1280px] mx-auto">
            {activeView === 'overview' && (
              <ContabilOverview
                workspace={workspace}
                onNavigate={setActiveView}
                onToggleObligation={handleToggleObligation}
              />
            )}

            {activeView === 'obligations' && (
              <ContabilObligations
                obligations={workspace.obligations}
                clients={workspace.clients}
                onSaveObligation={handleSaveObligation}
                onToggleObligation={handleToggleObligation}
                onDeleteObligation={handleDeleteObligation}
              />
            )}

            {activeView === 'closing' && (
              <ContabilClosing
                closings={workspace.closings}
                clients={workspace.clients}
                onToggleStep={handleToggleClosingStep}
                onGenerateForActiveClients={handleGenerateClosings}
                onDeleteClosing={handleDeleteClosing}
                onUpdateNotes={handleUpdateClosingNotes}
              />
            )}

            {activeView === 'cashflow' && (
              <ContabilCashflow
                entries={workspace.entries}
                clients={workspace.clients}
                onSaveEntry={handleSaveEntry}
                onToggleEntryPaid={handleToggleEntryPaid}
                onDeleteEntry={handleDeleteEntry}
              />
            )}

            {activeView === 'clients' && (
              <ContabilClients
                clients={workspace.clients}
                obligations={workspace.obligations}
                onSaveClient={handleSaveClient}
                onDeleteClient={handleDeleteClient}
              />
            )}

            {activeView === 'profile' && (
              <ContabilProfile
                workspace={workspace}
                isDemo={effectiveDemo}
                onSaveProfile={handleSaveProfile}
                onResetWorkspace={handleResetWorkspace}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegação contábil móvel"
        className="md:hidden sticky bottom-0 z-30 bg-[#132322] border-t border-teal-900 grid grid-cols-5 shrink-0 pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.filter((item) => item.id !== 'profile').map(({ id, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`relative py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-medium whitespace-nowrap transition-colors ${
                active ? 'text-teal-300 font-semibold' : 'text-slate-400'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-3 right-3 h-[2px] rounded-b bg-teal-400" />
              )}
              <Icon className="w-4 h-4" />
              <span>{VIEW_META[id].shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#132322] text-white text-xs font-medium px-4 py-2 rounded-md shadow-lg border border-teal-800 whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
