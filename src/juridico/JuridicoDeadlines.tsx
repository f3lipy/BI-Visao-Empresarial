import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEADLINE_PRIORITIES,
  type Deadline,
  type DeadlineCountType,
  type DeadlinePriority,
  type LegalCase,
  type LegalClient,
} from './types';
import { addDaysISO, formatDateBR, relativeDeadlineLabel, todayISO } from './utils';

interface JuridicoDeadlinesProps {
  deadlines: Deadline[];
  cases: LegalCase[];
  clients: LegalClient[];
  onSaveDeadline: (deadline: Deadline) => void;
  onToggleDeadline: (id: string) => void;
  onDeleteDeadline: (id: string) => void;
}

export const JuridicoDeadlines: React.FC<JuridicoDeadlinesProps> = ({
  deadlines,
  cases,
  clients,
  onSaveDeadline,
  onToggleDeadline,
  onDeleteDeadline,
}) => {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'done' | 'all'>('pending');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Deadline | null>(null);

  // Calculator helper state
  const [calcBase, setCalcBase] = useState(todayISO());
  const [calcDays, setCalcDays] = useState(15);
  const [calcType, setCalcType] = useState<DeadlineCountType>('business');
  const calcResult = useMemo(
    () => addDaysISO(calcBase, calcDays, calcType),
    [calcBase, calcDays, calcType]
  );

  // Form state
  const [title, setTitle] = useState('');
  const [baseDate, setBaseDate] = useState('');
  const [daysCount, setDaysCount] = useState('');
  const [countType, setCountType] = useState<DeadlineCountType>('business');
  const [dueDate, setDueDate] = useState(todayISO());
  const [priority, setPriority] = useState<DeadlinePriority>('Alta');
  const [caseId, setCaseId] = useState('');
  const [clientId, setClientId] = useState('');
  const [notes, setNotes] = useState('');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);
  const caseMap = useMemo(() => new Map(cases.map((c) => [c.id, c.cnj])), [cases]);

  const filtered = useMemo(
    () =>
      [...deadlines]
        .filter((d) =>
          statusFilter === 'pending'
            ? !d.completed
            : statusFilter === 'done'
            ? d.completed
            : true
        )
        .filter((d) => (priorityFilter === 'ALL' ? true : d.priority === priorityFilter))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [deadlines, statusFilter, priorityFilter]
  );

  const openCreate = (presetDueDate?: string, presetBase?: string, presetDays?: number, presetType?: DeadlineCountType) => {
    setEditing(null);
    setTitle('');
    setBaseDate(presetBase ?? '');
    setDaysCount(presetDays !== undefined ? String(presetDays) : '');
    setCountType(presetType ?? 'business');
    setDueDate(presetDueDate ?? todayISO());
    setPriority('Alta');
    setCaseId('');
    setClientId('');
    setNotes('');
    setShowModal(true);
  };

  const openEdit = (dl: Deadline) => {
    setEditing(dl);
    setTitle(dl.title);
    setBaseDate(dl.baseDate ?? '');
    setDaysCount(dl.daysCount !== undefined ? String(dl.daysCount) : '');
    setCountType(dl.countType ?? 'business');
    setDueDate(dl.dueDate);
    setPriority(dl.priority);
    setCaseId(dl.caseId ?? '');
    setClientId(dl.clientId ?? '');
    setNotes(dl.notes ?? '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const nowISO = new Date().toISOString();
    const numericDays = daysCount ? Number(daysCount) : undefined;
    onSaveDeadline({
      id: editing?.id ?? `dl_${Date.now()}`,
      title: trimmed,
      dueDate,
      baseDate: baseDate || undefined,
      daysCount: numericDays && Number.isFinite(numericDays) ? numericDays : undefined,
      countType: baseDate && numericDays ? countType : undefined,
      priority,
      caseId: caseId || undefined,
      clientId: clientId || undefined,
      completed: editing?.completed ?? false,
      completedAt: editing?.completedAt,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? nowISO,
      updatedAt: nowISO,
    });
    setShowModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Prazos processuais
          </h2>
          <p className="text-xs text-neutral-500">
            Acompanhamento de vencimentos fatais e calculadora automática em dias úteis ou corridos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo prazo</span>
        </button>
      </div>

      {/* Inline Deadline Calculator */}
      <div className="bg-[#1f242e] text-white rounded-md p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-3">
          <Calculator className="w-4 h-4" />
          <span>Calculadora de prazo processual</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Data inicial</label>
            <input
              type="date"
              value={calcBase}
              onChange={(e) => setCalcBase(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-800 border border-slate-700 text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Dias</label>
            <input
              type="number"
              min={0}
              max={3650}
              value={calcDays}
              onChange={(e) => setCalcDays(Number(e.target.value) || 0)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-800 border border-slate-700 text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Contagem</label>
            <select
              value={calcType}
              onChange={(e) => setCalcType(e.target.value as DeadlineCountType)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-800 border border-slate-700 text-white"
            >
              <option value="business">Dias úteis (seg–sex)</option>
              <option value="calendar">Dias corridos</option>
            </select>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400 mb-1">Vencimento estimado</span>
            <div className="font-mono text-base font-semibold text-amber-300 tabular-nums py-1">
              {formatDateBR(calcResult)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => openCreate(calcResult, calcBase, calcDays, calcType)}
            className="px-3 py-2 text-xs font-semibold rounded-md bg-amber-600 hover:bg-amber-500 text-white transition-colors whitespace-nowrap"
          >
            Usar no novo prazo
          </button>
        </div>
      </div>

      {/* Filters & List */}
      <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-neutral-200 p-0.5 bg-neutral-50">
              {[
                { id: 'pending' as const, label: 'Pendentes' },
                { id: 'done' as const, label: 'Concluídos' },
                { id: 'all' as const, label: 'Todos' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-white text-neutral-950 shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filtrar por prioridade"
              className="text-xs border border-neutral-200 rounded-md px-2.5 py-1.5 bg-white text-neutral-700"
            >
              <option value="ALL">Todas as prioridades</option>
              {DEADLINE_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <span className="text-[11px] text-neutral-500">{filtered.length} prazo(s)</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center">
            <Clock className="w-7 h-7 text-neutral-300 mx-auto" />
            <p className="text-xs text-neutral-500 mt-2">
              Nenhum prazo encontrado para os filtros atuais.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {filtered.map((dl) => {
              const rel = relativeDeadlineLabel(dl.dueDate, dl.completed);
              const priorityBadge =
                dl.priority === 'Fatal'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : dl.priority === 'Alta'
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : 'bg-neutral-100 text-neutral-700 border-neutral-200';
              const toneColor =
                rel.tone === 'overdue'
                  ? 'text-red-700 font-semibold'
                  : rel.tone === 'today'
                  ? 'text-amber-800 font-semibold'
                  : rel.tone === 'soon'
                  ? 'text-amber-700 font-medium'
                  : rel.tone === 'done'
                  ? 'text-teal-700 font-medium'
                  : 'text-neutral-500';

              return (
                <li key={dl.id} className="p-4 flex items-start gap-3 hover:bg-neutral-50/70">
                  <button
                    type="button"
                    onClick={() => onToggleDeadline(dl.id)}
                    aria-label={dl.completed ? 'Reabrir prazo' : 'Concluir prazo'}
                    className="mt-0.5 text-neutral-400 hover:text-teal-700 shrink-0"
                  >
                    {dl.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-teal-700" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          dl.completed ? 'line-through text-neutral-400' : 'text-neutral-950'
                        }`}
                      >
                        {dl.title}
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${priorityBadge}`}>
                        {dl.priority}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 mt-0.5 flex flex-wrap gap-x-2">
                      <span className="font-mono text-neutral-700 tabular-nums">
                        Vence: {formatDateBR(dl.dueDate)}
                      </span>
                      <span>·</span>
                      <span className={toneColor}>{rel.label}</span>
                      {dl.baseDate && dl.daysCount && (
                        <>
                          <span>·</span>
                          <span className="text-[11px]">
                            {dl.daysCount} {dl.countType === 'business' ? 'dias úteis' : 'dias corridos'} desde {formatDateBR(dl.baseDate)}
                          </span>
                        </>
                      )}
                    </div>
                    {(dl.clientId || dl.caseId) && (
                      <div className="text-[11px] font-mono text-neutral-600 mt-1">
                        {dl.clientId ? clientMap.get(dl.clientId) : ''}
                        {dl.clientId && dl.caseId ? ' · ' : ''}
                        {dl.caseId ? caseMap.get(dl.caseId) : ''}
                      </div>
                    )}
                    {dl.notes && (
                      <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{dl.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(dl)}
                      aria-label="Editar prazo"
                      className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDeadline(dl.id)}
                      aria-label="Remover prazo"
                      className="p-1.5 rounded text-neutral-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-lg border border-neutral-200 shadow-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                {editing ? 'Editar prazo' : 'Novo prazo processual'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded hover:bg-neutral-100 text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Descrição do prazo *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Contestação / Recurso de Apelação"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Data de vencimento *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Prioridade
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as DeadlinePriority)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {DEADLINE_PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-md bg-neutral-50 border border-neutral-200">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                    Data base (opcional)
                  </label>
                  <input
                    type="date"
                    value={baseDate}
                    onChange={(e) => {
                      const nextBase = e.target.value;
                      setBaseDate(nextBase);
                      if (nextBase && daysCount) {
                        setDueDate(addDaysISO(nextBase, Number(daysCount) || 0, countType));
                      }
                    }}
                    className="w-full px-2 py-1.5 text-xs border border-neutral-200 rounded bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">Dias</label>
                  <input
                    type="number"
                    min={0}
                    max={3650}
                    value={daysCount}
                    onChange={(e) => {
                      const nextDays = e.target.value;
                      setDaysCount(nextDays);
                      if (baseDate && nextDays) {
                        setDueDate(addDaysISO(baseDate, Number(nextDays) || 0, countType));
                      }
                    }}
                    placeholder="15"
                    className="w-full px-2 py-1.5 text-xs border border-neutral-200 rounded bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">Tipo</label>
                  <select
                    value={countType}
                    onChange={(e) => {
                      const nextType = e.target.value as DeadlineCountType;
                      setCountType(nextType);
                      if (baseDate && daysCount) {
                        setDueDate(addDaysISO(baseDate, Number(daysCount) || 0, nextType));
                      }
                    }}
                    className="w-full px-2 py-1.5 text-xs border border-neutral-200 rounded bg-white"
                  >
                    <option value="business">Úteis</option>
                    <option value="calendar">Corridos</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Cliente</label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    <option value="">Nenhum</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Processo</label>
                  <select
                    value={caseId}
                    onChange={(e) => setCaseId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    <option value="">Nenhum</option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>{c.cnj} — {c.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-md resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700"
                >
                  {editing ? 'Salvar alterações' : 'Adicionar prazo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
