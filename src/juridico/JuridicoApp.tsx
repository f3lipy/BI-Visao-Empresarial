import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  Clock,
  LayoutDashboard,
  LogIn,
  LogOut,
  Scale,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AuthMode, AuthSession } from '../types/auth';
import type {
  AgendaEvent,
  Deadline,
  JuridicoView,
  JuridicoWorkspace,
  LawyerProfile,
  LegalCase,
  LegalClient,
} from './types';
import { createBlankJuridicoWorkspace, createDemoJuridicoWorkspace } from './data';
import { JuridicoOverview } from './JuridicoOverview';
import { JuridicoAgenda } from './JuridicoAgenda';
import { JuridicoDeadlines } from './JuridicoDeadlines';
import { JuridicoCases } from './JuridicoCases';
import { JuridicoClients } from './JuridicoClients';
import { JuridicoProfile } from './JuridicoProfile';
import { buildJuridicoSummary } from '../utils/assistantContext';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface JuridicoAppProps {
  session: AuthSession | null;
  isDemo: boolean;
  onBackToEmpresarial: () => void;
  onOpenContabil?: () => void;
  onRequestAuth: (mode?: AuthMode) => void;
  onSignOut?: () => void;
  onRegisterContextProvider?: (provider: () => string) => void;
}

function getJuridicoStorageKey(userId: string): string {
  return `bi_visao_juridica_user_${userId}_v1`;
}

function isValidJuridicoWorkspace(parsed: unknown): parsed is JuridicoWorkspace {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as JuridicoWorkspace;
  return (
    Boolean(candidate.profile) &&
    Array.isArray(candidate.clients) &&
    Array.isArray(candidate.cases) &&
    Array.isArray(candidate.events) &&
    Array.isArray(candidate.deadlines)
  );
}

function loadJuridicoWorkspace(
  session: AuthSession | null,
  isDemo: boolean
): JuridicoWorkspace {
  if (!session || isDemo) {
    return createDemoJuridicoWorkspace();
  }
  try {
    const raw = localStorage.getItem(getJuridicoStorageKey(session.userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidJuridicoWorkspace(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and fall back cleanly
  }
  return createBlankJuridicoWorkspace({
    name: session.name,
    email: session.email,
  });
}

const VIEW_META: Record<JuridicoView, { label: string; shortLabel: string }> = {
  overview: { label: 'Visão geral', shortLabel: 'Início' },
  agenda: { label: 'Agenda', shortLabel: 'Agenda' },
  deadlines: { label: 'Prazos', shortLabel: 'Prazos' },
  cases: { label: 'Processos', shortLabel: 'Processos' },
  clients: { label: 'Clientes', shortLabel: 'Clientes' },
  profile: { label: 'Escritório', shortLabel: 'Escritório' },
};

const NAV_ITEMS: {
  id: JuridicoView;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'agenda', icon: CalendarClock },
  { id: 'deadlines', icon: Clock },
  { id: 'cases', icon: Briefcase },
  { id: 'clients', icon: Users },
  { id: 'profile', icon: Building2 },
];

export const JuridicoApp: React.FC<JuridicoAppProps> = ({
  session,
  isDemo,
  onBackToEmpresarial,
  onOpenContabil,
  onRequestAuth,
  onSignOut,
  onRegisterContextProvider,
}) => {
  const effectiveDemo = !session || isDemo;
  const ownerKey = session ? `${session.userId}:${isDemo ? 'demo' : 'real'}` : 'guest:demo';

  const [workspaceOwnerKey, setWorkspaceOwnerKey] = useState<string>(ownerKey);
  const [workspace, setWorkspace] = useState<JuridicoWorkspace>(() =>
    loadJuridicoWorkspace(session, isDemo)
  );
  const [activeView, setActiveView] = useState<JuridicoView>('overview');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (onRegisterContextProvider) {
      onRegisterContextProvider(() => buildJuridicoSummary(workspace));
    }
  }, [workspace, onRegisterContextProvider]);

  // Reset isolated workspace when account or demo mode changes
  useEffect(() => {
    if (workspaceOwnerKey === ownerKey) return;
    setWorkspace(loadJuridicoWorkspace(session, isDemo));
    setWorkspaceOwnerKey(ownerKey);
    setActiveView('overview');
  }, [ownerKey, workspaceOwnerKey, session, isDemo]);

  // Persist strictly for real authenticated users (never demo/guest)
  useEffect(() => {
    if (!session || isDemo || workspaceOwnerKey !== ownerKey) return;
    try {
      localStorage.setItem(getJuridicoStorageKey(session.userId), JSON.stringify(workspace));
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

  // CRUD handlers
  const handleSaveEvent = (evt: AgendaEvent) => {
    setWorkspace((prev) => {
      const exists = prev.events.some((e) => e.id === evt.id);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        events: exists
          ? prev.events.map((e) => (e.id === evt.id ? evt : e))
          : [evt, ...prev.events],
      };
    });
    showNotice('Compromisso salvo na agenda.');
  };

  const handleDeleteEvent = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      events: prev.events.filter((e) => e.id !== id),
    }));
    showNotice('Compromisso removido.');
  };

  const handleSaveDeadline = (dl: Deadline) => {
    setWorkspace((prev) => {
      const exists = prev.deadlines.some((d) => d.id === dl.id);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        deadlines: exists
          ? prev.deadlines.map((d) => (d.id === dl.id ? dl : d))
          : [dl, ...prev.deadlines],
      };
    });
    showNotice('Prazo salvo.');
  };

  const handleToggleDeadline = (id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      deadlines: prev.deadlines.map((d) =>
        d.id === id
          ? {
              ...d,
              completed: !d.completed,
              completedAt: !d.completed ? today : undefined,
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
  };

  const handleDeleteDeadline = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      deadlines: prev.deadlines.filter((d) => d.id !== id),
    }));
    showNotice('Prazo removido.');
  };

  const handleSaveCase = (item: LegalCase, isNew: boolean) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cases: isNew
        ? [item, ...prev.cases]
        : prev.cases.map((c) => (c.id === item.id ? item : c)),
    }));
    showNotice(isNew ? 'Processo cadastrado.' : 'Processo atualizado.');
  };

  const handleDeleteCase = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cases: prev.cases.filter((c) => c.id !== id),
      events: prev.events.map((e) => (e.caseId === id ? { ...e, caseId: undefined } : e)),
      deadlines: prev.deadlines.map((d) => (d.caseId === id ? { ...d, caseId: undefined } : d)),
    }));
    showNotice('Processo excluído.');
  };

  const handleAddCaseUpdate = (caseId: string, description: string, date: string) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: now,
      cases: prev.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              updatedAt: now,
              updates: [
                { id: `upd_${Date.now()}`, date, description },
                ...c.updates,
              ],
            }
          : c
      ),
    }));
    showNotice('Andamento registrado.');
  };

  const handleDeleteCaseUpdate = (caseId: string, updateId: string) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: now,
      cases: prev.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              updatedAt: now,
              updates: c.updates.filter((u) => u.id !== updateId),
            }
          : c
      ),
    }));
  };

  const handleSaveClient = (item: LegalClient, isNew: boolean) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      clients: isNew
        ? [item, ...prev.clients]
        : prev.clients.map((cl) => (cl.id === item.id ? item : cl)),
    }));
    showNotice(isNew ? 'Cliente cadastrado.' : 'Cliente atualizado.');
  };

  const handleDeleteClient = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      clients: prev.clients.filter((cl) => cl.id !== id),
      cases: prev.cases.map((c) => (c.clientId === id ? { ...c, clientId: undefined } : c)),
      events: prev.events.map((e) => (e.clientId === id ? { ...e, clientId: undefined } : e)),
      deadlines: prev.deadlines.map((d) =>
        d.clientId === id ? { ...d, clientId: undefined } : d
      ),
    }));
    showNotice('Cliente removido.');
  };

  const handleSaveProfile = (profile: LawyerProfile) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      profile,
    }));
    showNotice('Perfil do escritório atualizado.');
  };

  const handleResetWorkspace = () => {
    if (effectiveDemo) {
      setWorkspace(createDemoJuridicoWorkspace());
      showNotice('Dados de demonstração restaurados.');
    } else if (session) {
      setWorkspace(
        createBlankJuridicoWorkspace({
          name: session.name,
          email: session.email,
        })
      );
      showNotice('Módulo jurídico reiniciado em branco.');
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
      <header className="sticky top-0 z-30 h-14 bg-[#1f242e] text-white border-b border-slate-700/80 px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-md bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4 stroke-[2.2]" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display font-bold text-sm sm:text-[15px] tracking-tight whitespace-nowrap truncate">
                BI Visão Jurídica
              </span>
              <span className="hidden sm:inline text-slate-500" aria-hidden="true">
                /
              </span>
              <span className="hidden sm:inline text-xs font-medium text-amber-300 truncate">
                {VIEW_META[activeView].label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile quick access to Escritório & Empresarial */}
          <button
            type="button"
            onClick={() => setActiveView('profile')}
            title="Configurações do escritório"
            aria-label="Escritório"
            className={`md:hidden p-2 rounded-md transition-colors ${
              activeView === 'profile'
                ? 'bg-slate-700 text-amber-300'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
          </button>

          <PWAInstallButton
            variant="header"
            className="border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-amber-300"
          />

          <button
            type="button"
            onClick={onBackToEmpresarial}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">BI Empresarial</span>
            <span className="sm:hidden">BI</span>
          </button>

          {session ? (
            <div className="relative pl-1.5 border-l border-slate-700">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAccountMenu((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={showAccountMenu}
                title={session.name}
                className="w-8 h-8 rounded-md bg-amber-600/20 border border-amber-500/40 text-amber-200 text-[11px] font-semibold font-display flex items-center justify-center hover:bg-amber-600/30 transition-colors overflow-hidden"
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
                      <div className="text-[11px] text-amber-800 font-medium mt-1">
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
                  {onOpenContabil && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onOpenContabil();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                    >
                      <Calculator className="w-3.5 h-3.5 text-teal-700" />
                      <span>Ir para BI Visão Contábil</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false);
                      onBackToEmpresarial();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-amber-700" />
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
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Entrar</span>
            </button>
          )}
        </div>
      </header>

      {/* Demo Banner */}
      {effectiveDemo && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 sm:px-5 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-amber-950">
          <p className="leading-snug">
            <strong>Modo demonstração</strong> · Os dados exibidos são fictícios e{' '}
            <strong className="font-semibold">alterações não são salvas</strong> ao sair.
          </p>
          {!session && (
            <button
              type="button"
              onClick={() => onRequestAuth('register')}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded border border-amber-400 bg-white text-amber-900 hover:bg-amber-100 font-semibold whitespace-nowrap shrink-0"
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
        <aside className="hidden md:flex w-[200px] lg:w-[220px] bg-[#1f242e] text-slate-300 flex-col shrink-0 border-r border-slate-800">
          <nav aria-label="Navegação jurídica" className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map(({ id, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-amber-600/15 text-amber-300 border border-amber-500/30 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{VIEW_META[id].label}</span>
                </button>
              );
            })}
          </nav>

          {/* Bottom-left switch back to BI Visão Empresarial (+ Contábil) */}
          <div className="p-3 border-t border-slate-800 space-y-1.5">
            {onOpenContabil && (
              <button
                type="button"
                onClick={onOpenContabil}
                title="Abrir BI Visão Contábil"
                className="w-full px-3 py-2 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-300 hover:text-teal-300 hover:bg-slate-800/80 border border-transparent transition-colors"
              >
                <Calculator className="w-4 h-4 shrink-0" />
                <span className="truncate">BI Contábil</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToEmpresarial}
              title="Voltar para BI Visão Empresarial"
              className="w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-200 bg-slate-800/70 hover:bg-slate-700 border border-slate-700 transition-colors"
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
              <JuridicoOverview
                workspace={workspace}
                onNavigate={setActiveView}
                onToggleDeadline={handleToggleDeadline}
              />
            )}

            {activeView === 'agenda' && (
              <JuridicoAgenda
                events={workspace.events}
                cases={workspace.cases}
                clients={workspace.clients}
                onSaveEvent={handleSaveEvent}
                onDeleteEvent={handleDeleteEvent}
              />
            )}

            {activeView === 'deadlines' && (
              <JuridicoDeadlines
                deadlines={workspace.deadlines}
                cases={workspace.cases}
                clients={workspace.clients}
                onSaveDeadline={handleSaveDeadline}
                onToggleDeadline={handleToggleDeadline}
                onDeleteDeadline={handleDeleteDeadline}
              />
            )}

            {activeView === 'cases' && (
              <JuridicoCases
                cases={workspace.cases}
                clients={workspace.clients}
                onSaveCase={handleSaveCase}
                onDeleteCase={handleDeleteCase}
                onAddCaseUpdate={handleAddCaseUpdate}
                onDeleteCaseUpdate={handleDeleteCaseUpdate}
              />
            )}

            {activeView === 'clients' && (
              <JuridicoClients
                clients={workspace.clients}
                cases={workspace.cases}
                onSaveClient={handleSaveClient}
                onDeleteClient={handleDeleteClient}
              />
            )}

            {activeView === 'profile' && (
              <JuridicoProfile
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
        aria-label="Navegação jurídica móvel"
        className="md:hidden sticky bottom-0 z-30 bg-[#1f242e] border-t border-slate-700 grid grid-cols-5 shrink-0 pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.filter((item) => item.id !== 'profile').map(({ id, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`relative py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-medium whitespace-nowrap transition-colors ${
                active ? 'text-amber-300 font-semibold' : 'text-slate-400'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-3 right-3 h-[2px] rounded-b bg-amber-500" />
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
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1f242e] text-white text-xs font-medium px-4 py-2 rounded-md shadow-lg border border-slate-700 whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
