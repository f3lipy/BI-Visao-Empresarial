import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calculator,
  Database,
  Download,
  GitBranch,
  KeyRound,
  LogOut,
  MailCheck,
  Plus,
  Scale,
  SlidersHorizontal,
  TableProperties,
  Upload,
  UserPlus,
} from 'lucide-react';
import { onAuthStateChanged, sendEmailVerification, signOut } from 'firebase/auth';
import type {
  BIWorkspace,
  ColumnType,
  CrossFilter,
  DataTable,
  VisualConfig,
  VisualType,
  WorkspaceView,
} from './types/bi';
import { createRetailWorkspace } from './data/sampleDatasets';
import { createBlankWorkspace } from './data/emptyWorkspace';
import {
  applyCrossFilters,
  buildJoinedDataset,
  CHART_PALETTE,
  evaluateFormulaOnRow,
} from './utils/dataEngine';
import { ReportCanvas } from './components/ReportCanvas';
import { RightInspector } from './components/RightInspector';
import { DataView } from './components/DataView';
import { ModelView } from './components/ModelView';
import type { AuthMode, AuthSession } from './types/auth';
import { AuthScreen } from './components/AuthScreen';
import { ImportModal } from './components/ImportModal';
import { ExportModal } from './components/ExportModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { JuridicoApp } from './juridico/JuridicoApp';
import { ContabilApp } from './contabil/ContabilApp';
import { AssistantWidget, type AssistantModule } from './components/AssistantWidget';
import { buildEmpresarialSummary } from './utils/assistantContext';
import {
  auth,
  mapFirebaseAuthError,
  resolveAuthProviderId,
  resolveDisplayName,
  syncUserProfile,
} from './firebase';

const LEGACY_DEMO_STORAGE_KEYS = [
  'bi_visao_empresarial_workspace_demo_v1',
  'bi_visao_empresarial_workspace_v1',
  'vertice_bi_workspace_v1',
];

function isDemoAccount(session: AuthSession | null): boolean {
  return Boolean(session && (session.provider === 'demo' || session.isSeededDemo));
}

function clearPersistedDemoWorkspaces(): void {
  try {
    for (const key of LEGACY_DEMO_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors silently
  }
}

function getRealUserStorageKey(userId: string): string {
  return `bi_visao_empresarial_workspace_user_${userId}_v1`;
}

function isValidWorkspace(parsed: unknown): parsed is BIWorkspace {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as BIWorkspace;
  return Array.isArray(candidate.tables) && Array.isArray(candidate.pages) && candidate.pages.length > 0;
}

function loadWorkspaceForSession(session: AuthSession): BIWorkspace {
  // Demo sessions are strictly ephemeral: never read or keep saved demo edits.
  if (isDemoAccount(session)) {
    clearPersistedDemoWorkspaces();
    return createRetailWorkspace();
  }

  try {
    const raw = localStorage.getItem(getRealUserStorageKey(session.userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidWorkspace(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and fall back safely
  }
  return createBlankWorkspace();
}

export default function App() {
  const [workspace, setWorkspace] = useState<BIWorkspace>(() => createBlankWorkspace());
  const [workspaceOwnerId, setWorkspaceOwnerId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<WorkspaceView>('report');
  const [activePageId, setActivePageId] = useState<string>('');
  const [selectedVisualId, setSelectedVisualId] = useState<string | null>(null);
  const [crossFilters, setCrossFilters] = useState<CrossFilter[]>([]);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showMobileInspector, setShowMobileInspector] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const resolveSystemFromHash = (): 'empresarial' | 'juridico' | 'contabil' => {
    if (typeof window === 'undefined') return 'empresarial';
    if (window.location.hash.startsWith('#/juridico')) return 'juridico';
    if (window.location.hash.startsWith('#/contabil')) return 'contabil';
    return 'empresarial';
  };

  const [activeSystem, setActiveSystem] = useState<'empresarial' | 'juridico' | 'contabil'>(
    resolveSystemFromHash
  );
  const [toast, setToast] = useState<string | null>(null);
  const juridicoSummaryRef = useRef<(() => string) | null>(null);
  const contabilSummaryRef = useRef<(() => string) | null>(null);

  const registerJuridicoProvider = useCallback((fn: () => string) => {
    juridicoSummaryRef.current = fn;
  }, []);
  const registerContabilProvider = useCallback((fn: () => string) => {
    contabilSummaryRef.current = fn;
  }, []);

  const openSystem = (next: 'empresarial' | 'juridico' | 'contabil') => {
    setActiveSystem(next);
    const targetHash =
      next === 'juridico' ? '#/juridico' : next === 'contabil' ? '#/contabil' : '#/';
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  useEffect(() => {
    const syncFromHash = () => {
      setActiveSystem(resolveSystemFromHash());
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  // Sync active Firebase Auth session (preserving explicit local demo session)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const provider = resolveAuthProviderId(firebaseUser);
        const name = resolveDisplayName(firebaseUser);
        if (firebaseUser.emailVerified) {
          void syncUserProfile(firebaseUser, name).catch((err) => {
            console.error('Erro ao sincronizar perfil:', err);
          });
        }
        setSession({
          userId: firebaseUser.uid,
          name,
          email: firebaseUser.email ?? '',
          roleLabel:
            provider === 'google.com'
              ? 'Conta Google'
              : firebaseUser.emailVerified
              ? 'Conta verificada'
              : 'Verificação pendente',
          signedInAt: new Date().toISOString(),
          provider,
          emailVerified: firebaseUser.emailVerified,
          photoURL: firebaseUser.photoURL ?? undefined,
          isSeededDemo: false,
        });
      } else {
        setSession((prev) => (prev?.provider === 'demo' ? prev : null));
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Purge any previously stored demo/legacy workspace snapshots on startup
  useEffect(() => {
    clearPersistedDemoWorkspaces();
  }, []);

  // Load the isolated workspace strictly belonging to the active account
  useEffect(() => {
    if (!session) {
      setWorkspaceOwnerId(null);
      setWorkspace(createBlankWorkspace());
      setActivePageId('');
      setSelectedVisualId(null);
      setCrossFilters([]);
      setActiveView('report');
      return;
    }
    if (workspaceOwnerId === session.userId) return;
    const loaded = loadWorkspaceForSession(session);
    setWorkspace(loaded);
    setWorkspaceOwnerId(session.userId);
    setActivePageId(loaded.pages[0]?.id ?? '');
    setSelectedVisualId(null);
    setCrossFilters([]);
    setActiveView('report');
  }, [session, workspaceOwnerId]);

  // Persist workspace changes ONLY for real authenticated accounts (never demo)
  useEffect(() => {
    if (!session || isDemoAccount(session) || workspaceOwnerId !== session.userId) return;
    try {
      localStorage.setItem(getRealUserStorageKey(session.userId), JSON.stringify(workspace));
    } catch {
      // Ignore quota exceeded silently
    }
  }, [workspace, session, workspaceOwnerId]);

  // Escape key clears active selection or closes open modals/menus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAccountMenu) setShowAccountMenu(false);
        else if (showMobileInspector) setShowMobileInspector(false);
        else if (showImport) setShowImport(false);
        else if (showExport) setShowExport(false);
        else setSelectedVisualId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showImport, showExport, showAccountMenu, showMobileInspector]);

  const showNotice = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  // Join star-schema tables once per data/relationship update
  const { rows: joinedRows, columns: joinedColumns } = useMemo(
    () =>
      buildJoinedDataset(
        workspace.tables,
        workspace.relationships,
        workspace.primaryFactTableId
      ),
    [workspace.tables, workspace.relationships, workspace.primaryFactTableId]
  );

  const fullyFilteredRows = useMemo(
    () => applyCrossFilters(joinedRows, crossFilters),
    [joinedRows, crossFilters]
  );

  const activePage =
    workspace.pages.find((p) => p.id === activePageId) ?? workspace.pages[0];

  const selectedVisual =
    activePage?.visuals.find((v) => v.id === selectedVisualId) ?? null;

  // Cross-filtering handler
  const handleToggleFilter = (
    field: string,
    label: string,
    value: string,
    sourceVisualId: string
  ) => {
    setCrossFilters((prev) => {
      const existing = prev.find((f) => f.field === field);
      if (!existing) {
        return [...prev, { field, label, values: [value], sourceVisualId }];
      }
      const alreadySelected = existing.values.includes(value);
      const nextValues = alreadySelected
        ? existing.values.filter((v) => v !== value)
        : [...existing.values, value];

      if (nextValues.length === 0) {
        return prev.filter((f) => f.field !== field);
      }
      return prev.map((f) =>
        f.field === field ? { ...f, values: nextValues, sourceVisualId } : f
      );
    });
  };

  const handleClearFieldFilter = (field: string) => {
    setCrossFilters((prev) => prev.filter((f) => f.field !== field));
  };

  const handleClearAllFilters = () => {
    setCrossFilters([]);
  };

  const canEdit = Boolean(session);
  const isDemoSession = isDemoAccount(session);

  const handleSignOut = async (nextMode: AuthMode = 'login') => {
    setShowAccountMenu(false);
    setAuthMode(nextMode);
    if (isDemoAccount(session)) {
      clearPersistedDemoWorkspaces();
    } else if (session) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error('Erro ao encerrar sessão:', err);
      }
    }
    setWorkspaceOwnerId(null);
    setWorkspace(createBlankWorkspace());
    setActivePageId('');
    setSelectedVisualId(null);
    setCrossFilters([]);
    setActiveView('report');
    setSession(null);
  };

  const handleResendVerification = async () => {
    setShowAccountMenu(false);
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      showNotice('E-mail de confirmação reenviado. Verifique sua caixa de entrada.');
    } catch (err) {
      showNotice(mapFirebaseAuthError(err));
    }
  };

  // Visual CRUD
  const handleUpdateVisual = (visualId: string, patch: Partial<VisualConfig>) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              visuals: p.visuals.map((v) => (v.id === visualId ? { ...v, ...patch } : v)),
            }
          : p
      ),
    }));
  };

  const handleCreateVisualOfType = (type: VisualType) => {
    if (!canEdit) return;
    const numCols = joinedColumns.filter(
      (c) => c.type === 'number' || c.type === 'currency' || c.type === 'percent'
    );
    const catCols = joinedColumns.filter((c) => c.type === 'text' || c.type === 'date');
    const defaultY = numCols[0];
    const defaultY2 = numCols[1] ?? numCols[0];
    const defaultX = catCols[0] ?? joinedColumns[0];

    const titles: Record<VisualType, string> = {
      kpi: defaultY ? `Total de ${defaultY.label}` : 'Contagem de Registros',
      bar: `${defaultY?.label ?? 'Registros'} por ${defaultX?.label ?? 'Categoria'}`,
      horizontalBar: `Ranking por ${defaultX?.label ?? 'Categoria'}`,
      line: `Tendência por ${defaultX?.label ?? 'Período'}`,
      area: `Evolução por ${defaultX?.label ?? 'Período'}`,
      donut: `Participação por ${defaultX?.label ?? 'Categoria'}`,
      scatter: `${defaultY?.label ?? 'X'} vs. ${defaultY2?.label ?? 'Y'}`,
      table: 'Tabela Detalhada',
      slicer: defaultX?.label ?? 'Filtro',
    };

    const newVisual: VisualConfig = {
      id: `v_${Date.now()}`,
      title: titles[type],
      type,
      colSpan: type === 'kpi' ? 3 : type === 'slicer' ? 4 : type === 'table' ? 12 : 6,
      height: type === 'kpi' || type === 'slicer' ? 'sm' : type === 'table' ? 'lg' : 'md',
      xField: type === 'kpi' ? undefined : defaultX?.key,
      yField: type === 'slicer' ? undefined : defaultY?.key,
      y2Field: type === 'scatter' ? defaultY2?.key : undefined,
      aggregation: defaultY ? 'sum' : 'count',
      y2Aggregation: 'sum',
      format:
        defaultY?.type === 'currency'
          ? 'currency'
          : defaultY?.type === 'percent'
          ? 'percent'
          : 'number',
      color: CHART_PALETTE[activePage.visuals.length % CHART_PALETTE.length],
      sortBy: 'valueDesc',
      tableColumns: type === 'table' ? joinedColumns.slice(0, 7).map((c) => c.key) : undefined,
    };

    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      pages: prev.pages.map((p) =>
        p.id === activePage.id ? { ...p, visuals: [...p.visuals, newVisual] } : p
      ),
    }));
    setActiveView('report');
    setSelectedVisualId(newVisual.id);
    showNotice(`Visual "${newVisual.title}" adicionado ao relatório.`);
  };

  const handleMoveVisual = (visualId: string, direction: -1 | 1) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const idx = p.visuals.findIndex((v) => v.id === visualId);
        const nextIdx = idx + direction;
        if (idx < 0 || nextIdx < 0 || nextIdx >= p.visuals.length) return p;
        const copy = [...p.visuals];
        const [item] = copy.splice(idx, 1);
        copy.splice(nextIdx, 0, item);
        return { ...p, visuals: copy };
      }),
    }));
  };

  const handleDuplicateVisual = (visualId: string) => {
    if (!canEdit) return;
    const src = activePage.visuals.find((v) => v.id === visualId);
    if (!src) return;
    const clone: VisualConfig = {
      ...src,
      id: `v_${Date.now()}`,
      title: `${src.title} (Cópia)`,
    };
    setWorkspace((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id ? { ...p, visuals: [...p.visuals, clone] } : p
      ),
    }));
    setSelectedVisualId(clone.id);
  };

  const handleDeleteVisual = (visualId: string) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, visuals: p.visuals.filter((v) => v.id !== visualId) }
          : p
      ),
    }));
    if (selectedVisualId === visualId) setSelectedVisualId(null);
  };

  // Page CRUD
  const handleAddPage = () => {
    if (!canEdit) return;
    const newPage = {
      id: `page_${Date.now()}`,
      name: `Página ${workspace.pages.length + 1}`,
      visuals: [],
    };
    setWorkspace((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageId(newPage.id);
    setSelectedVisualId(null);
  };

  const handleRenamePage = (pageId: string, newName: string) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, name: newName } : p)),
    }));
  };

  const handleDeletePage = (pageId: string) => {
    if (!canEdit || workspace.pages.length <= 1) return;
    const remaining = workspace.pages.filter((p) => p.id !== pageId);
    setWorkspace((prev) => ({ ...prev, pages: remaining }));
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
      setSelectedVisualId(null);
    }
  };

  // Calculated Column
  const handleAddCalculatedColumn = (
    tableId: string,
    label: string,
    formula: string,
    type: ColumnType
  ): { error?: string } => {
    if (!canEdit) return { error: 'Seu perfil possui acesso somente de visualização.' };
    const trimmedLabel = label.trim();
    const trimmedFormula = formula.trim();
    if (!trimmedLabel || !trimmedFormula) {
      return { error: 'Informe um nome e uma fórmula válida.' };
    }
    const key = trimmedLabel.replace(/[^a-zA-Z0-9_]/g, '_');
    const targetTable = workspace.tables.find((t) => t.id === tableId);
    if (!targetTable) return { error: 'Tabela não encontrada.' };
    if (targetTable.columns.some((c) => c.key === key)) {
      return { error: `Já existe uma coluna com o identificador "${key}".` };
    }

    const updatedRows = targetTable.rows.map((row) => ({
      ...row,
      [key]: evaluateFormulaOnRow(trimmedFormula, row),
    }));

    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              columns: [
                ...t.columns,
                { key, label: trimmedLabel, type, calculated: true, formula: trimmedFormula },
              ],
              rows: updatedRows,
            }
          : t
      ),
    }));

    showNotice(`Coluna "${trimmedLabel}" criada com sucesso.`);
    return {};
  };

  // Model View Handlers
  const handleMoveTable = (tableId: string, pos: { x: number; y: number }) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === tableId ? { ...t, position: pos } : t)),
    }));
  };

  const handleToggleRelActive = (relId: string) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      relationships: prev.relationships.map((r) =>
        r.id === relId ? { ...r, active: !r.active } : r
      ),
    }));
  };

  const handleDeleteRel = (relId: string) => {
    if (!canEdit) return;
    setWorkspace((prev) => ({
      ...prev,
      relationships: prev.relationships.filter((r) => r.id !== relId),
    }));
  };

  // Data Import / Workspace Switching
  const handleLoadWorkspace = (next: BIWorkspace) => {
    if (!canEdit) return;
    setWorkspace(next);
    setActivePageId(next.pages[0]?.id ?? '');
    setSelectedVisualId(null);
    setCrossFilters([]);
    setActiveView('report');
    showNotice(`Modelo "${next.name}" carregado.`);
  };

  const handleImportTable = (table: DataTable, replaceWorkspace: boolean) => {
    if (!canEdit) return;
    if (replaceWorkspace) {
      const numCols = table.columns.filter(
        (c) => c.type === 'number' || c.type === 'currency' || c.type === 'percent'
      );
      const catCols = table.columns.filter((c) => c.type === 'text' || c.type === 'date');
      const primaryNum = numCols[0];
      const secondaryNum = numCols[1];
      const primaryCat = catCols[0];
      const secondaryCat = catCols[1] ?? catCols[0];

      const visuals: VisualConfig[] = [];
      if (primaryNum) {
        visuals.push({
          id: `v_auto_kpi1_${Date.now()}`,
          title: `Total de ${primaryNum.label}`,
          type: 'kpi',
          colSpan: secondaryNum ? 4 : 6,
          height: 'sm',
          yField: primaryNum.key,
          aggregation: 'sum',
          format: primaryNum.type === 'currency' ? 'currency' : primaryNum.type === 'percent' ? 'percent' : 'number',
          color: '#D97706',
          compareLabel: `${table.rows.length.toLocaleString('pt-BR')} registros`,
        });
      }
      if (secondaryNum) {
        visuals.push({
          id: `v_auto_kpi2_${Date.now()}`,
          title: `Total de ${secondaryNum.label}`,
          type: 'kpi',
          colSpan: 4,
          height: 'sm',
          yField: secondaryNum.key,
          aggregation: 'sum',
          format: secondaryNum.type === 'currency' ? 'currency' : secondaryNum.type === 'percent' ? 'percent' : 'number',
          color: '#0F766E',
          compareLabel: 'Soma acumulada',
        });
      }
      visuals.push({
        id: `v_auto_kpi3_${Date.now()}`,
        title: 'Registros Totais',
        type: 'kpi',
        colSpan: secondaryNum ? 4 : 6,
        height: 'sm',
        aggregation: 'count',
        format: 'number',
        color: '#1D4ED8',
        compareLabel: 'Linhas importadas',
      });

      if (primaryCat) {
        visuals.push({
          id: `v_auto_bar_${Date.now()}`,
          title: `${primaryNum?.label ?? 'Contagem'} por ${primaryCat.label}`,
          type: 'bar',
          colSpan: 8,
          height: 'md',
          xField: primaryCat.key,
          yField: primaryNum?.key,
          aggregation: primaryNum ? 'sum' : 'count',
          format: primaryNum?.type === 'currency' ? 'currency' : 'number',
          color: '#D97706',
          sortBy: 'valueDesc',
          showLabels: true,
        });
      }
      if (secondaryCat) {
        visuals.push({
          id: `v_auto_donut_${Date.now()}`,
          title: `Participação por ${secondaryCat.label}`,
          type: 'donut',
          colSpan: 4,
          height: 'md',
          xField: secondaryCat.key,
          yField: primaryNum?.key,
          aggregation: primaryNum ? 'sum' : 'count',
          format: primaryNum?.type === 'currency' ? 'currency' : 'number',
          color: '#0F766E',
          sortBy: 'valueDesc',
        });
      }
      visuals.push({
        id: `v_auto_table_${Date.now()}`,
        title: `Dados de ${table.name}`,
        type: 'table',
        colSpan: 12,
        height: 'lg',
        xField: primaryCat?.key,
        aggregation: 'sum',
        format: 'number',
        color: '#D97706',
        tableColumns: table.columns.slice(0, 8).map((c) => c.key),
      });

      const nextWs: BIWorkspace = {
        id: `ws_${Date.now()}`,
        name: table.name.replace(/_/g, ' '),
        description: `Relatório gerado a partir de ${table.name}`,
        primaryFactTableId: table.id,
        tables: [table],
        relationships: [],
        pages: [{ id: `page_${Date.now()}`, name: 'Visão Geral', visuals }],
        updatedAt: new Date().toISOString(),
      };
      handleLoadWorkspace(nextWs);
    } else {
      setWorkspace((prev) => ({
        ...prev,
        tables: [
          ...prev.tables,
          { ...table, position: { x: 100 + prev.tables.length * 40, y: 120 + prev.tables.length * 30 } },
        ],
      }));
      showNotice(`Tabela "${table.name}" adicionada ao modelo.`);
    }
  };

  const getAssistantContext = useCallback((): string => {
    if (activeSystem === 'juridico') {
      return juridicoSummaryRef.current ? juridicoSummaryRef.current() : '';
    }
    if (activeSystem === 'contabil') {
      return contabilSummaryRef.current ? contabilSummaryRef.current() : '';
    }
    if (session) {
      return buildEmpresarialSummary(
        workspace,
        fullyFilteredRows,
        joinedColumns,
        crossFilters
      );
    }
    return '';
  }, [activeSystem, session, workspace, fullyFilteredRows, joinedColumns, crossFilters]);

  if (!authReady) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#0F172A] text-white">
        <div className="flex flex-col items-center gap-3">
          <span className="w-9 h-9 rounded bg-amber-600 text-white flex items-center justify-center">
            <BarChart3 className="w-5 h-5 stroke-[2.2]" />
          </span>
          <span className="text-xs text-slate-300">Carregando BI Visão Empresarial...</span>
        </div>
      </div>
    );
  }

  const isShowingEntryScreen = !session;

  const assistantModule: AssistantModule =
    activeSystem === 'juridico'
      ? 'juridico'
      : activeSystem === 'contabil'
      ? 'contabil'
      : session
      ? 'empresarial'
      : 'auth';

  const assistantNode = (
    <AssistantWidget
      activeModule={assistantModule}
      getContextSummary={getAssistantContext}
      bottomOffsetClass={
        isShowingEntryScreen
          ? 'bottom-[82px] md:bottom-[68px]'
          : activeSystem === 'empresarial'
          ? 'bottom-[74px] md:bottom-[50px]'
          : 'bottom-[74px] md:bottom-[20px]'
      }
    />
  );

  if (activeSystem === 'juridico') {
    if (!session) {
      return (
        <div className="min-h-dvh w-full overflow-x-hidden bg-[#1f242e]">
          <AuthScreen
            variant="juridico"
            initialMode={authMode}
            onAuthenticated={(nextSession, notice) => {
              setSession(nextSession);
              setShowAccountMenu(false);
              if (notice) showNotice(notice);
            }}
            onOpenEmpresarial={() => openSystem('empresarial')}
            onOpenContabil={() => openSystem('contabil')}
          />
          {assistantNode}
        </div>
      );
    }

    return (
      <>
        <JuridicoApp
          session={session}
          isDemo={isDemoAccount(session)}
          onBackToEmpresarial={() => openSystem('empresarial')}
          onOpenContabil={() => openSystem('contabil')}
          onRegisterContextProvider={registerJuridicoProvider}
          onRequestAuth={(mode = 'login') => {
            setAuthMode(mode);
            void handleSignOut(mode);
          }}
          onSignOut={() => {
            void handleSignOut('login');
          }}
        />
        {assistantNode}
      </>
    );
  }

  if (activeSystem === 'contabil') {
    if (!session) {
      return (
        <div className="min-h-dvh w-full overflow-x-hidden bg-[#132322]">
          <AuthScreen
            variant="contabil"
            initialMode={authMode}
            onAuthenticated={(nextSession, notice) => {
              setSession(nextSession);
              setShowAccountMenu(false);
              if (notice) showNotice(notice);
            }}
            onOpenEmpresarial={() => openSystem('empresarial')}
            onOpenJuridico={() => openSystem('juridico')}
          />
          {assistantNode}
        </div>
      );
    }

    return (
      <>
        <ContabilApp
          session={session}
          isDemo={isDemoAccount(session)}
          onBackToEmpresarial={() => openSystem('empresarial')}
          onOpenJuridico={() => openSystem('juridico')}
          onRegisterContextProvider={registerContabilProvider}
          onRequestAuth={(mode = 'login') => {
            setAuthMode(mode);
            void handleSignOut(mode);
          }}
          onSignOut={() => {
            void handleSignOut('login');
          }}
        />
        {assistantNode}
      </>
    );
  }

  if (!session) {
    return (
      <div className="min-h-dvh w-full overflow-x-hidden bg-[#0F172A]">
        <AuthScreen
          variant="empresarial"
          initialMode={authMode}
          onAuthenticated={(nextSession, notice) => {
            setSession(nextSession);
            setShowAccountMenu(false);
            if (notice) showNotice(notice);
          }}
          onOpenJuridico={() => openSystem('juridico')}
          onOpenContabil={() => openSystem('contabil')}
        />
        {assistantNode}
      </div>
    );
  }

  const userInitials = session.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="min-h-dvh lg:h-dvh w-full flex flex-col lg:overflow-hidden bg-[#F3F4F6] text-neutral-900"
      onClick={() => {
        if (showAccountMenu) setShowAccountMenu(false);
      }}
    >
      {/* Top Command Header: crisp single row on lg+, clean stacked bar on mobile & tablet */}
      <header className="sticky top-0 shrink-0 z-30 bg-white border-b border-neutral-200">
        <div className="h-12 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-7 h-7 rounded bg-amber-600 text-white flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 stroke-[2.2]" />
              </span>
              <span className="font-display font-bold text-[14px] sm:text-[15px] tracking-tight text-neutral-950 whitespace-nowrap truncate">
                BI Visão Empresarial
              </span>
            </div>
            <span className="hidden lg:inline text-neutral-300 select-none shrink-0" aria-hidden="true">/</span>
            {canEdit ? (
              <input
                type="text"
                value={workspace.name}
                onChange={(e) => setWorkspace((prev) => ({ ...prev, name: e.target.value }))}
                aria-label="Nome do relatório"
                className="hidden lg:block text-sm font-medium text-neutral-700 hover:text-neutral-950 focus:text-neutral-950 bg-transparent px-1.5 py-0.5 rounded border border-transparent hover:border-neutral-200 focus:border-amber-600 focus:outline-none truncate max-w-[320px] min-w-0 flex-1"
              />
            ) : (
              <span className="hidden lg:block text-sm font-medium text-neutral-700 truncate max-w-[320px] min-w-0 flex-1">
                {workspace.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => setShowImport(true)}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5 text-amber-700" />
                  <span>Obter dados</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCreateVisualOfType('bar')}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo visual</span>
                </button>

                {activeView === 'report' && (
                  <button
                    type="button"
                    onClick={() => setShowMobileInspector(true)}
                    aria-label="Abrir painel de visualizações e dados"
                    className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" />
                    <span className="hidden sm:inline">Painel</span>
                  </button>
                )}
              </>
            )}

            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => setShowExport(true)}
              aria-label="Exportar"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exportar</span>
            </button>

          {/* Compact User Account Menu */}
          <div className="relative pl-1.5 ml-0.5 border-l border-neutral-200">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowAccountMenu((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={showAccountMenu}
              title={`${session.name} · ${session.roleLabel}`}
              className="w-8 h-8 rounded-md bg-slate-900 text-white text-[11px] font-semibold font-display flex items-center justify-center hover:bg-slate-800 transition-colors shrink-0 overflow-hidden"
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
                className="absolute right-0 mt-2 w-64 bg-white border border-neutral-200 rounded-md shadow-lg py-1.5 z-50"
              >
                <div className="px-3.5 py-2.5 border-b border-neutral-100">
                  <div className="text-xs font-semibold text-neutral-900 truncate">
                    {session.name}
                  </div>
                  <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                    {session.email}
                  </div>
                  <div className="text-[11px] text-amber-800 font-medium mt-1">
                    {session.roleLabel}
                    {session.isSeededDemo ? ' · Conta demo' : ''}
                  </div>
                </div>

                {!session.isSeededDemo && session.provider === 'password' && !session.emailVerified && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleResendVerification()}
                    className="w-full px-3.5 py-2 text-left text-xs text-amber-800 hover:bg-amber-50 flex items-center gap-2 font-medium"
                  >
                    <MailCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Reenviar verificação de e-mail</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleSignOut('register')}
                  className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                >
                  <UserPlus className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Criar outra conta</span>
                </button>

                {session.isSeededDemo ? (
                  <div className="px-3.5 py-2 text-[11px] text-neutral-400 space-y-1">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                      <span>Senha fixa (conta de demonstração)</span>
                    </div>
                    <p className="pl-5.5 text-[11px] text-neutral-400 leading-snug">
                      Alterações não são salvas ao sair.
                    </p>
                  </div>
                ) : session.provider === 'google.com' ? (
                  <div className="px-3.5 py-2 text-[11px] text-neutral-400 flex items-center gap-2">
                    <KeyRound className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                    <span>Senha gerenciada pelo Google</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSignOut('recover')}
                    className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Redefinir senha</span>
                  </button>
                )}

                <PWAInstallButton
                  variant="menu"
                  onAction={() => setShowAccountMenu(false)}
                />

                <div className="my-1 border-t border-neutral-100" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleSignOut('login')}
                  className="w-full px-3.5 py-2 text-left text-xs text-red-700 hover:bg-red-50 flex items-center gap-2 font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair da conta</span>
                </button>
              </div>
            )}
          </div>
        </div>
        </div>
        {/* Mobile & Tablet secondary bar: editable report name (+ quick buttons on mobile) */}
        <div className="lg:hidden px-3 sm:px-4 py-2 border-t border-neutral-100 bg-neutral-50/70 flex items-center gap-2 overflow-x-auto">
          {canEdit ? (
            <input
              type="text"
              value={workspace.name}
              onChange={(e) => setWorkspace((prev) => ({ ...prev, name: e.target.value }))}
              aria-label="Nome do relatório"
              className="text-xs font-semibold text-neutral-800 bg-white px-2.5 py-1.5 rounded-md border border-neutral-200 focus:border-amber-600 focus:outline-none min-w-[120px] max-w-md flex-1"
            />
          ) : (
            <span className="text-xs font-semibold text-neutral-800 truncate flex-1">
              {workspace.name}
            </span>
          )}
          {canEdit && (
            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowImport(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-800 whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-amber-700" />
                <span>Dados</span>
              </button>
              <button
                type="button"
                onClick={() => handleCreateVisualOfType('bar')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Visual</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col md:flex-row min-w-0 lg:min-h-0">
        {/* Classic Power BI Left View Rail (desktop/tablet md+) */}
        <nav
          aria-label="Modos de exibição"
          className="hidden md:flex w-[72px] bg-white border-r border-neutral-200 flex-col items-center py-2.5 gap-1 shrink-0"
        >
          {[
            { id: 'report' as WorkspaceView, label: 'Relatório', icon: BarChart3 },
            { id: 'data' as WorkspaceView, label: 'Dados', icon: TableProperties },
            { id: 'model' as WorkspaceView, label: 'Modelo', icon: GitBranch },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`relative w-14 h-12 rounded-md flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                  active
                    ? 'bg-amber-50 text-amber-900 font-semibold'
                    : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-amber-600" />
                )}
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="mt-auto pt-2 border-t border-neutral-100 w-12 flex flex-col items-center gap-1">
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowImport(true)}
                title="Trocar ou importar base de dados"
                className="w-12 h-9 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
              >
                <Database className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openSystem('juridico')}
              title="Abrir BI Visão Jurídica"
              aria-label="Abrir BI Visão Jurídica"
              className="w-14 py-1.5 rounded-md flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-neutral-600 hover:text-amber-900 hover:bg-amber-50 transition-colors"
            >
              <Scale className="w-4 h-4" />
              <span>Jurídico</span>
            </button>
          </div>
        </nav>

        {/* Active View Content */}
        {activeView === 'report' && (
          <>
            <ReportCanvas
              pages={workspace.pages}
              activePageId={activePage?.id ?? ''}
              selectedVisualId={selectedVisualId}
              rows={joinedRows}
              columns={joinedColumns}
              crossFilters={crossFilters}
              onSelectPage={(id) => {
                setActivePageId(id);
                setSelectedVisualId(null);
              }}
              onAddPage={handleAddPage}
              onRenamePage={handleRenamePage}
              onDeletePage={handleDeletePage}
              onSelectVisual={setSelectedVisualId}
              onMoveVisual={handleMoveVisual}
              onDuplicateVisual={handleDuplicateVisual}
              onDeleteVisual={handleDeleteVisual}
              onToggleFilter={handleToggleFilter}
              onClearFieldFilter={handleClearFieldFilter}
              onClearAllFilters={handleClearAllFilters}
              onAddVisual={() => handleCreateVisualOfType('bar')}
              onOpenImport={() => setShowImport(true)}
              canEdit={canEdit}
            />
            {canEdit && (
              <RightInspector
                tables={workspace.tables}
                columns={joinedColumns}
                selectedVisual={selectedVisual}
                onUpdateVisual={handleUpdateVisual}
                onCreateVisualOfType={handleCreateVisualOfType}
                mobileOpen={showMobileInspector}
                onCloseMobile={() => setShowMobileInspector(false)}
              />
            )}
          </>
        )}

        {activeView === 'data' && (
          <DataView
            tables={workspace.tables}
            onAddCalculatedColumn={handleAddCalculatedColumn}
            onOpenImport={() => setShowImport(true)}
            canEdit={canEdit}
          />
        )}

        {activeView === 'model' && (
          <ModelView
            tables={workspace.tables}
            relationships={workspace.relationships}
            onMoveTable={handleMoveTable}
            onToggleRelationshipActive={handleToggleRelActive}
            onDeleteRelationship={handleDeleteRel}
            onOpenImport={() => setShowImport(true)}
            canEdit={canEdit}
          />
        )}
      </div>

      {/* Desktop/Tablet slim bottom bar: anchors BI Visão Contábil strictly in the bottom-right corner */}
      <footer className="hidden md:flex shrink-0 h-10 bg-white border-t border-neutral-200 px-3 items-center justify-end z-20">
        <button
          type="button"
          onClick={() => openSystem('contabil')}
          title="Abrir BI Visão Contábil"
          aria-label="Abrir BI Visão Contábil"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-neutral-200 bg-neutral-50 hover:bg-teal-50 hover:border-teal-400 text-xs font-medium text-neutral-700 hover:text-teal-900 transition-colors whitespace-nowrap"
        >
          <Calculator className="w-3.5 h-3.5 text-teal-700 shrink-0" />
          <span>BI Visão Contábil</span>
        </button>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden sticky bottom-0 z-30 bg-white border-t border-neutral-200 grid grid-cols-6 shrink-0 pb-[env(safe-area-inset-bottom)]"
      >
        {[
          { id: 'report' as WorkspaceView, label: 'Relatório', icon: BarChart3 },
          { id: 'data' as WorkspaceView, label: 'Dados', icon: TableProperties },
          { id: 'model' as WorkspaceView, label: 'Modelo', icon: GitBranch },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setShowMobileInspector(false);
              }}
              className={`relative py-2.5 px-0.5 flex flex-col items-center justify-center gap-1 text-[9.5px] sm:text-[10px] font-medium transition-colors whitespace-nowrap ${
                active ? 'text-amber-800 font-semibold' : 'text-neutral-500'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-2 right-2 h-[2px] rounded-b bg-amber-600" />
              )}
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowImport(true)}
          className="py-2.5 px-0.5 flex flex-col items-center justify-center gap-1 text-[9.5px] sm:text-[10px] font-medium text-neutral-500 active:text-amber-800 whitespace-nowrap"
        >
          <Database className="w-4 h-4" />
          <span>Importar</span>
        </button>
        <button
          type="button"
          onClick={() => openSystem('juridico')}
          title="Abrir BI Visão Jurídica"
          aria-label="Abrir BI Visão Jurídica"
          className="py-2.5 px-0.5 flex flex-col items-center justify-center gap-1 text-[9.5px] sm:text-[10px] font-medium text-neutral-500 active:text-amber-800 whitespace-nowrap"
        >
          <Scale className="w-4 h-4" />
          <span>Jurídico</span>
        </button>
        <button
          type="button"
          onClick={() => openSystem('contabil')}
          title="Abrir BI Visão Contábil"
          aria-label="Abrir BI Visão Contábil"
          className="py-2.5 px-0.5 flex flex-col items-center justify-center gap-1 text-[9.5px] sm:text-[10px] font-medium text-neutral-500 active:text-teal-800 whitespace-nowrap"
        >
          <Calculator className="w-4 h-4" />
          <span>Contábil</span>
        </button>
      </nav>

      {/* Modals */}
      {canEdit && showImport && (
        <ImportModal
          isDemo={isDemoSession}
          onClose={() => setShowImport(false)}
          onLoadWorkspace={handleLoadWorkspace}
          onImportTable={handleImportTable}
        />
      )}

      {showExport && (
        <ExportModal
          workspace={workspace}
          filteredRows={fullyFilteredRows}
          columns={joinedColumns}
          isDemo={isDemoSession}
          onClose={() => setShowExport(false)}
          onResetDefault={() =>
            handleLoadWorkspace(
              isDemoSession ? createRetailWorkspace() : createBlankWorkspace()
            )
          }
          canEdit={canEdit}
        />
      )}

      {/* Subtle Toast Notice */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 bg-neutral-900 text-white text-xs font-medium px-4 py-2 rounded-md shadow-lg"
        >
          {toast}
        </div>
      )}

      {assistantNode}
    </div>
  );
}
