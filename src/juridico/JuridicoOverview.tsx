import React, { useMemo } from 'react';
import {
  AlertCircle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Scale,
  Users,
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
import type { JuridicoView, JuridicoWorkspace } from './types';
import {
  AREA_COLORS,
  daysUntil,
  formatCompactBRL,
  formatCurrencyBRL,
  formatDateBR,
  relativeDeadlineLabel,
  STATUS_COLORS,
} from './utils';

interface JuridicoOverviewProps {
  workspace: JuridicoWorkspace;
  onNavigate: (view: JuridicoView) => void;
  onToggleDeadline: (id: string) => void;
}

export const JuridicoOverview: React.FC<JuridicoOverviewProps> = ({
  workspace,
  onNavigate,
  onToggleDeadline,
}) => {
  const { cases, clients, events, deadlines } = workspace;

  const isEmpty =
    cases.length === 0 &&
    clients.length === 0 &&
    events.length === 0 &&
    deadlines.length === 0;

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c.name])),
    [clients]
  );

  const metrics = useMemo(() => {
    const activeCases = cases.filter((c) => c.status !== 'Arquivado');
    const totalValue = activeCases.reduce((sum, c) => sum + (c.value || 0), 0);
    const pendingDeadlines = deadlines.filter((d) => !d.completed);
    const fatalPending = pendingDeadlines.filter((d) => d.priority === 'Fatal');
    const upcomingEvents = events.filter(
      (e) => e.status === 'Agendado' && daysUntil(e.date) >= 0 && daysUntil(e.date) <= 7
    );
    return {
      activeCasesCount: activeCases.length,
      totalCasesCount: cases.length,
      totalValue,
      pendingDeadlinesCount: pendingDeadlines.length,
      fatalPendingCount: fatalPending.length,
      upcomingEventsCount: upcomingEvents.length,
      clientsCount: clients.length,
    };
  }, [cases, clients, events, deadlines]);

  const casesByArea = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cases) {
      map.set(c.area, (map.get(c.area) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        color: AREA_COLORS[name] ?? '#64748B',
      }))
      .sort((a, b) => b.count - a.count);
  }, [cases]);

  const valueByStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cases) {
      map.set(c.status, (map.get(c.status) ?? 0) + (c.value || 0));
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: STATUS_COLORS[name] ?? '#64748B',
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [cases]);

  const urgentDeadlines = useMemo(
    () =>
      [...deadlines]
        .filter((d) => !d.completed)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [deadlines]
  );

  const nextEvents = useMemo(
    () =>
      [...events]
        .filter((e) => e.status === 'Agendado' && daysUntil(e.date) >= 0)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
        .slice(0, 5),
    [events]
  );

  if (isEmpty) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="w-12 h-12 rounded-lg bg-[#1f242e] text-amber-400 flex items-center justify-center mx-auto">
          <Scale className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-neutral-950 mt-5">
          Painel jurídico em branco
        </h2>
        <p className="text-sm text-neutral-500 mt-2 leading-relaxed">
          Cadastre seus clientes, processos, prazos e audiências para acompanhar indicadores e vencimentos em um único lugar.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('clients')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo cliente</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cases')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Cadastrar processo</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('deadlines')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Adicionar prazo</span>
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
          onClick={() => onNavigate('cases')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-amber-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Processos ativos</span>
            <Briefcase className="w-4 h-4 text-amber-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {metrics.activeCasesCount}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1">
            {metrics.totalCasesCount} no total · {metrics.clientsCount} clientes
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cases')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-amber-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Valor em disputa</span>
            <Scale className="w-4 h-4 text-teal-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {formatCompactBRL(metrics.totalValue)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 tabular-nums">
            {formatCurrencyBRL(metrics.totalValue)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('deadlines')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-amber-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Prazos pendentes</span>
            <AlertCircle className="w-4 h-4 text-rose-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {metrics.pendingDeadlinesCount}
          </div>
          <div className="text-[11px] text-rose-700 font-medium mt-1">
            {metrics.fatalPendingCount === 1
              ? '1 prazo fatal pendente'
              : `${metrics.fatalPendingCount} prazos fatais pendentes`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('agenda')}
          className="text-left bg-white border border-neutral-200 rounded-md p-4 hover:border-amber-500/60 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500">
            <span>Agenda (próx. 7 dias)</span>
            <CalendarClock className="w-4 h-4 text-blue-700" />
          </div>
          <div className="font-mono text-2xl font-semibold text-neutral-950 mt-2 tabular-nums">
            {metrics.upcomingEventsCount}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1">
            Audiências e compromissos agendados
          </div>
        </button>
      </div>

      {/* Charts Row */}
      {cases.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-md p-4">
            <div className="mb-3">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Processos por área jurídica
              </h3>
              <p className="text-xs text-neutral-500">
                Distribuição quantitativa da carteira ativa e histórica
              </p>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={casesByArea} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 11, fill: '#374151' }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val} processo(s)`, 'Quantidade']}
                    contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E5E7EB' }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={18}>
                    {casesByArea.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-md p-4">
            <div className="mb-3">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Valor da causa por status
              </h3>
              <p className="text-xs text-neutral-500">
                Volume financeiro consolidado em R$
              </p>
            </div>
            {valueByStatus.length > 0 ? (
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-3">
                <div className="h-[180px] w-full sm:w-1/2 lg:w-full xl:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={valueByStatus}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={2}
                      >
                        {valueByStatus.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatCurrencyBRL(Number(val ?? 0))}
                        contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E5E7EB' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="w-full sm:w-1/2 lg:w-full xl:w-1/2 space-y-2">
                  {valueByStatus.map((entry) => (
                    <li key={entry.name} className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 text-neutral-700 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="font-mono text-[11px] font-medium text-neutral-900 tabular-nums shrink-0">
                        {formatCompactBRL(entry.value)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-xs text-neutral-400">
                Sem valores monetários cadastrados.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Actionable Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Urgent Deadlines */}
        <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700" />
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Próximos prazos processuais
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('deadlines')}
              className="text-xs font-medium text-amber-700 hover:text-amber-900"
            >
              Ver todos
            </button>
          </div>
          {urgentDeadlines.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Nenhum prazo pendente no momento.
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {urgentDeadlines.map((dl) => {
                const rel = relativeDeadlineLabel(dl.dueDate, dl.completed);
                const toneColor =
                  rel.tone === 'overdue'
                    ? 'text-red-700'
                    : rel.tone === 'today'
                    ? 'text-amber-800'
                    : rel.tone === 'soon'
                    ? 'text-amber-700'
                    : 'text-neutral-500';
                return (
                  <li key={dl.id} className="px-4 py-3 flex items-start gap-3 hover:bg-neutral-50/70">
                    <button
                      type="button"
                      onClick={() => onToggleDeadline(dl.id)}
                      aria-label="Marcar prazo como concluído"
                      className="mt-0.5 text-neutral-400 hover:text-teal-700 shrink-0"
                    >
                      {dl.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-teal-700" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-neutral-900 truncate">
                        {dl.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                        {dl.clientId ? clientMap.get(dl.clientId) ?? 'Cliente' : 'Sem cliente vinculado'}
                        {' · '}
                        Prioridade {dl.priority}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-[11px] font-medium text-neutral-800 tabular-nums">
                        {formatDateBR(dl.dueDate)}
                      </div>
                      <div className={`text-[11px] font-medium ${toneColor}`}>{rel.label}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-700" />
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                Próximas audiências e compromissos
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agenda')}
              className="text-xs font-medium text-amber-700 hover:text-amber-900"
            >
              Ver agenda
            </button>
          </div>
          {nextEvents.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Nenhum compromisso futuro agendado.
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {nextEvents.map((evt) => (
                <li key={evt.id} className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-neutral-50/70">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-neutral-900 truncate">
                      {evt.title}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate mt-0.5">
                      {evt.type} · {evt.modality}
                      {evt.location ? ` · ${evt.location}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-[11px] font-medium text-neutral-800 tabular-nums">
                      {formatDateBR(evt.date)}
                    </div>
                    <div className="font-mono text-[11px] text-neutral-500 tabular-nums">
                      {evt.startTime}–{evt.endTime}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Quick footer hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-neutral-400" />
          <span>
            {workspace.profile.firmName || 'Seu escritório'}
            {workspace.profile.oab ? ` · OAB ${workspace.profile.oab}` : ''}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-amber-700 hover:text-amber-900 font-medium"
        >
          Dados do escritório e exportação
        </button>
      </div>
    </div>
  );
};
