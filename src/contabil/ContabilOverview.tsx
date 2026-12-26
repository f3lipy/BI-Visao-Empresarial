import React, { useMemo } from 'react';
import {
  AlertCircle,
  Building2,
  Calculator,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileSpreadsheet,
  Plus,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ContabilView, ContabilWorkspace } from './types';
import {
  CATEGORY_COLORS,
  closingProgress,
  currentCompetence,
  formatCompactBRL,
  formatCompetenceBR,
  formatCurrencyBRL,
  formatDateBR,
  REGIME_COLORS,
  relativeDueLabel,
} from './utils';

interface ContabilOverviewProps {
  workspace: ContabilWorkspace;
  onNavigate: (view: ContabilView) => void;
  onToggleObligation: (id: string) => void;
}

export const ContabilOverview: React.FC<ContabilOverviewProps> = ({
  workspace,
  onNavigate,
  onToggleObligation,
}) => {
  const { clients, obligations, closings, entries } = workspace;
  const activeComp = currentCompetence();

  const isEmpty =
    clients.length === 0 &&
    obligations.length === 0 &&
    closings.length === 0 &&
    entries.length === 0;

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c.name])),
    [clients]
  );

  const metrics = useMemo(() => {
    const activeClients = clients.filter(
      (c) => c.status === 'Ativo' || c.status === 'Implantação'
    );
    const monthlyFeeMRR = activeClients.reduce(
      (sum, c) => sum + (Number.isFinite(c.monthlyFee) ? c.monthlyFee : 0),
      0
    );
    const pendingObs = obligations.filter((o) => o.status !== 'Transmitida');
    const criticalObs = pendingObs.filter(
      (o) => o.priority === 'Crítica' || o.status === 'Em atraso'
    );

    const compClosings = closings.filter((cl) => cl.competence === activeComp);
    const completedClosings = compClosings.filter(
      (cl) => closingProgress(cl.checklist).percent === 100
    ).length;

    const incomeTotal = entries
      .filter((e) => e.type === 'Receita')
      .reduce((s, e) => s + e.amount, 0);
    const expenseTotal = entries
      .filter((e) => e.type === 'Despesa')
      .reduce((s, e) => s + e.amount, 0);

    return {
      activeClientsCount: activeClients.length,
      totalClientsCount: clients.length,
      monthlyFeeMRR,
      pendingObsCount: pendingObs.length,
      criticalObsCount: criticalObs.length,
      compClosingsTotal: compClosings.length,
      completedClosings,
      closingPct: compClosings.length
        ? Math.round((completedClosings / compClosings.length) * 100)
        : 0,
      netCashflow: incomeTotal - expenseTotal,
      incomeTotal,
      expenseTotal,
    };
  }, [clients, obligations, closings, entries, activeComp]);

  const clientsByRegime = useMemo(() => {
    const map = new Map<string, { count: number; fee: number }>();
    for (const c of clients) {
      const prev = map.get(c.regime) ?? { count: 0, fee: 0 };
      map.set(c.regime, { count: prev.count + 1, fee: prev.fee + (c.monthlyFee || 0) });
    }
    return Array.from(map.entries())
      .map(([name, val]) => ({
        name,
        count: val.count,
        fee: val.fee,
        color: REGIME_COLORS[name] ?? '#64748B',
      }))
      .sort((a, b) => b.fee - a.fee);
  }, [clients]);

  const obligationsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of obligations) {
      map.set(o.category, (map.get(o.category) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        color: CATEGORY_COLORS[name] ?? '#64748B',
      }))
      .sort((a, b) => b.count - a.count);
  }, [obligations]);

  const urgentObligations = useMemo(
    () =>
      [...obligations]
        .filter((o) => o.status !== 'Transmitida')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [obligations]
  );

  const closingSnapshot = useMemo(
    () =>
      [...closings]
        .filter((cl) => cl.competence === activeComp)
        .map((cl) => ({
          ...cl,
          clientName: clientMap.get(cl.clientId) ?? 'Cliente',
          progress: closingProgress(cl.checklist),
        }))
        .sort((a, b) => a.progress.percent - b.progress.percent)
        .slice(0, 5),
    [closings, activeComp, clientMap]
  );

  if (isEmpty) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="w-12 h-12 rounded-lg bg-[#132322] text-teal-400 flex items-center justify-center mx-auto">
          <Calculator className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-neutral-950 mt-5">
          Painel contábil em branco
        </h2>
        <p className="text-sm text-neutral-500 mt-2 leading-relaxed">
          Cadastre sua carteira de empresas, obrigações acessórias, fechamentos mensais e fluxo de honorários em um único ambiente.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('clients')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova empresa</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('obligations')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Cadastrar obrigação</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cashflow')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Lançar honorário</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('clients')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-teal-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Empresas na carteira</span>
            <Users className="w-4 h-4 text-teal-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {metrics.activeClientsCount}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1">
            {metrics.totalClientsCount} cadastradas no total
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cashflow')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-teal-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Receita recorrente (MRR)</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {formatCompactBRL(metrics.monthlyFeeMRR)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 tabular-nums">
            Saldo caixa: {formatCurrencyBRL(metrics.netCashflow)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('obligations')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-teal-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Obrigações pendentes</span>
            <AlertCircle className="w-4 h-4 text-rose-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {metrics.pendingObsCount}
          </div>
          <div className="text-[11px] text-rose-700 font-medium mt-1">
            {metrics.criticalObsCount === 1
              ? '1 crítica ou em atraso'
              : `${metrics.criticalObsCount} críticas ou em atraso`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('closing')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-teal-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Fechamentos ({formatCompetenceBR(activeComp)})</span>
            <ClipboardCheck className="w-4 h-4 text-blue-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {metrics.closingPct}%
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 tabular-nums">
            {metrics.completedClosings} de {metrics.compClosingsTotal} concluídos
          </div>
        </button>
      </div>

      {/* Charts Row */}
      {(clients.length > 0 || obligations.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-md p-4">
            <div className="mb-3">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Honorários por regime tributário
              </h3>
              <p className="text-xs text-neutral-500">
                Receita mensal consolidada por enquadramento fiscal
              </p>
            </div>
            {clientsByRegime.length > 0 ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={clientsByRegime} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <XAxis
                      type="number"
                      tickFormatter={(v) => formatCompactBRL(Number(v))}
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={118}
                      tick={{ fontSize: 11, fill: '#374151' }}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrencyBRL(Number(val ?? 0)), 'Honorários/mês']}
                      contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E5E7EB' }}
                    />
                    <Bar dataKey="fee" radius={[0, 4, 4, 0]} barSize={20}>
                      {clientsByRegime.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-xs text-neutral-400">
                Sem empresas cadastradas.
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-md p-4">
            <div className="mb-3">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Obrigações por esfera
              </h3>
              <p className="text-xs text-neutral-500">
                Distribuição das obrigações acessórias cadastradas
              </p>
            </div>
            {obligationsByCategory.length > 0 ? (
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-3">
                <div className="h-[180px] w-full sm:w-1/2 lg:w-full xl:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={obligationsByCategory}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={2}
                      >
                        {obligationsByCategory.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => [`${val} obrigação(ões)`, 'Quantidade']}
                        contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E5E7EB' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="w-full sm:w-1/2 lg:w-full xl:w-1/2 space-y-2">
                  {obligationsByCategory.map((entry) => (
                    <li key={entry.name} className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 text-neutral-700 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="font-mono text-[11px] font-medium text-neutral-900 tabular-nums shrink-0">
                        {entry.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-neutral-400">
                Sem obrigações cadastradas.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Actionable Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Urgent Obligations */}
        <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-teal-700" />
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Próximas obrigações acessórias
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('obligations')}
              className="text-xs font-medium text-teal-700 hover:text-teal-900"
            >
              Ver todas
            </button>
          </div>
          {urgentObligations.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Todas as obrigações estão transmitidas.
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {urgentObligations.map((ob) => {
                const rel = relativeDueLabel(ob.dueDate, ob.status === 'Transmitida');
                const toneColor =
                  rel.tone === 'overdue'
                    ? 'text-red-700'
                    : rel.tone === 'today'
                    ? 'text-amber-800'
                    : rel.tone === 'soon'
                    ? 'text-amber-700'
                    : 'text-neutral-500';
                return (
                  <li key={ob.id} className="px-4 py-3 flex items-start gap-3 hover:bg-neutral-50/70">
                    <button
                      type="button"
                      onClick={() => onToggleObligation(ob.id)}
                      aria-label="Marcar obrigação como transmitida"
                      className="mt-0.5 text-neutral-400 hover:text-teal-700 shrink-0"
                    >
                      {ob.status === 'Transmitida' ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-700" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-neutral-900 truncate">
                        {ob.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                        {ob.clientId ? clientMap.get(ob.clientId) ?? 'Empresa' : 'Geral'}
                        {' · '}
                        {ob.category}
                        {' · '}
                        {formatCompetenceBR(ob.competence)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-[11px] font-medium text-neutral-800 tabular-nums">
                        {formatDateBR(ob.dueDate)}
                      </div>
                      <div className={`text-[11px] font-medium ${toneColor}`}>{rel.label}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Closing Progress */}
        <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-teal-700" />
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Fechamento mensal · {formatCompetenceBR(activeComp)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('closing')}
              className="text-xs font-medium text-teal-700 hover:text-teal-900"
            >
              Abrir checklist
            </button>
          </div>
          {closingSnapshot.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Nenhum fechamento iniciado para {formatCompetenceBR(activeComp)}.
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {closingSnapshot.map((cl) => (
                <li key={cl.id} className="px-4 py-3 hover:bg-neutral-50/70">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-neutral-900 truncate">
                      {cl.clientName}
                    </span>
                    <span className="font-mono text-[11px] text-neutral-600 tabular-nums shrink-0">
                      {cl.progress.done}/{cl.progress.total} · {cl.progress.percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        cl.progress.percent === 100 ? 'bg-teal-600' : 'bg-amber-500'
                      }`}
                      style={{ width: `${cl.progress.percent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-neutral-400" />
          <span>
            {workspace.profile.firmName || 'Seu escritório contábil'}
            {workspace.profile.crc ? ` · CRC ${workspace.profile.crc}` : ''}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-teal-700 hover:text-teal-900 font-medium"
        >
          Dados do escritório e exportação
        </button>
      </div>
    </div>
  );
};
