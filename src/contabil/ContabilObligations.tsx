import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Circle,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  OBLIGATION_CATEGORIES,
  OBLIGATION_PRIORITIES,
  OBLIGATION_STATUSES,
  type AccountingClient,
  type ObligationCategory,
  type ObligationPriority,
  type ObligationStatus,
  type TaxObligation,
} from './types';
import {
  currentCompetence,
  estimateTax,
  formatCompetenceBR,
  formatCurrencyBRL,
  formatDateBR,
  OBLIGATION_STATUS_COLORS,
  relativeDueLabel,
  todayISO,
  type TaxSimulatorProfile,
} from './utils';

interface ContabilObligationsProps {
  obligations: TaxObligation[];
  clients: AccountingClient[];
  onSaveObligation: (item: TaxObligation) => void;
  onToggleObligation: (id: string) => void;
  onDeleteObligation: (id: string) => void;
}

export const ContabilObligations: React.FC<ContabilObligationsProps> = ({
  obligations,
  clients,
  onSaveObligation,
  onToggleObligation,
  onDeleteObligation,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TaxObligation | null>(null);

  // Tax Simulator state
  const [simRevenue, setSimRevenue] = useState('85000');
  const [simProfile, setSimProfile] = useState<TaxSimulatorProfile>('simples_iii');
  const parsedRevenue = Number(
    simRevenue.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')
  );
  const simResult = useMemo(
    () => estimateTax(Number.isFinite(parsedRevenue) ? parsedRevenue : 0, simProfile),
    [parsedRevenue, simProfile]
  );

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ObligationCategory>('Federal');
  const [competence, setCompetence] = useState(currentCompetence());
  const [dueDate, setDueDate] = useState(todayISO());
  const [priority, setPriority] = useState<ObligationPriority>('Alta');
  const [status, setStatus] = useState<ObligationStatus>('Pendente');
  const [clientId, setClientId] = useState('');
  const [amount, setAmount] = useState('');
  const [protocol, setProtocol] = useState('');
  const [notes, setNotes] = useState('');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...obligations]
      .filter((o) => (categoryFilter === 'ALL' ? true : o.category === categoryFilter))
      .filter((o) => (statusFilter === 'ALL' ? true : o.status === statusFilter))
      .filter((o) => {
        if (!q) return true;
        const clientName = o.clientId ? clientMap.get(o.clientId) ?? '' : '';
        return (
          o.title.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q) ||
          (o.protocol ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [obligations, categoryFilter, statusFilter, search, clientMap]);

  const openCreate = (preset?: { title?: string; amount?: number; notes?: string }) => {
    setEditing(null);
    setTitle(preset?.title ?? '');
    setCategory('Federal');
    setCompetence(currentCompetence());
    setDueDate(todayISO());
    setPriority('Alta');
    setStatus('Pendente');
    setClientId('');
    setAmount(preset?.amount ? preset.amount.toFixed(2).replace('.', ',') : '');
    setProtocol('');
    setNotes(preset?.notes ?? '');
    setShowModal(true);
  };

  const openEdit = (ob: TaxObligation) => {
    setEditing(ob);
    setTitle(ob.title);
    setCategory(ob.category);
    setCompetence(ob.competence);
    setDueDate(ob.dueDate);
    setPriority(ob.priority);
    setStatus(ob.status);
    setClientId(ob.clientId ?? '');
    setAmount(ob.amount !== undefined ? ob.amount.toFixed(2).replace('.', ',') : '');
    setProtocol(ob.protocol ?? '');
    setNotes(ob.notes ?? '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const parsedAmt = amount.trim()
      ? Number(amount.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''))
      : undefined;

    onSaveObligation({
      id: editing?.id ?? `ob_${Date.now()}`,
      title: trimmed,
      category,
      competence,
      dueDate,
      priority,
      status,
      clientId: clientId || undefined,
      amount: parsedAmt !== undefined && Number.isFinite(parsedAmt) ? parsedAmt : undefined,
      protocol: protocol.trim() || undefined,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    setShowModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Obrigações fiscais e acessórias
          </h2>
          <p className="text-xs text-neutral-500">
            Controle de entregas federais, estaduais, municipais e trabalhistas com simulador tributário rápido.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nova obrigação</span>
        </button>
      </div>

      {/* Inline Tax Simulator */}
      <div className="bg-[#132322] text-white rounded-md p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-teal-300 mb-3">
          <Calculator className="w-4 h-4" />
          <span>Simulador tributário rápido (referência mensal)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">
              Faturamento mensal (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={simRevenue}
              onChange={(e) => setSimRevenue(e.target.value)}
              placeholder="85000"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-900/70 border border-teal-900 text-white font-mono"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] text-slate-300 mb-1">
              Regime / Anexo
            </label>
            <select
              value={simProfile}
              onChange={(e) => setSimProfile(e.target.value as TaxSimulatorProfile)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-900/70 border border-teal-900 text-white"
            >
              <option value="simples_i">Simples Nacional — Anexo I (Comércio)</option>
              <option value="simples_iii">Simples Nacional — Anexo III (Serviços)</option>
              <option value="simples_v">Simples Nacional — Anexo V (Serviços)</option>
              <option value="presumido_comercio">Lucro Presumido — Comércio (Federal)</option>
              <option value="presumido_servico">Lucro Presumido — Serviços (c/ ISS 3%)</option>
              <option value="mei">MEI — DAS fixo mensal</option>
            </select>
          </div>
          <div>
            <span className="block text-[11px] text-slate-400 mb-1">
              Estimativa ({simResult.effectiveRate.toFixed(2).replace('.', ',')}%)
            </span>
            <div className="font-mono text-base font-semibold text-teal-300 tabular-nums py-1">
              {formatCurrencyBRL(simResult.estimatedTax)}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              openCreate({
                title: `Apuração — ${simResult.label.split('—')[0].trim()}`,
                amount: simResult.estimatedTax,
                notes: `${simResult.label} · Alíquota efetiva estimada: ${simResult.effectiveRate.toFixed(2).replace('.', ',')}%. ${simResult.note}`,
              })
            }
            className="px-3 py-2 text-xs font-semibold rounded-md bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
          >
            Gerar obrigação
          </button>
        </div>
        <p className="text-[11px] text-slate-400 mt-2.5">{simResult.note}</p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-neutral-200 rounded-md p-3 flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por obrigação, empresa ou protocolo..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200 focus:outline-none focus:border-teal-600"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por esfera"
            className="px-3 py-2 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700"
          >
            <option value="ALL">Todas as esferas</option>
            {OBLIGATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrar por status"
            className="px-3 py-2 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700"
          >
            <option value="ALL">Todos os status</option>
            {OBLIGATION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <FileSpreadsheet className="w-7 h-7 text-neutral-300 mx-auto" />
            <p className="text-xs text-neutral-500 mt-2">
              {obligations.length === 0
                ? 'Nenhuma obrigação fiscal cadastrada ainda.'
                : 'Nenhuma obrigação encontrada para os filtros selecionados.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {filtered.map((ob) => {
              const transmitted = ob.status === 'Transmitida';
              const rel = relativeDueLabel(ob.dueDate, transmitted);
              const statusColor = OBLIGATION_STATUS_COLORS[ob.status] ?? '#64748B';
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
                <li key={ob.id} className="p-4 flex items-start gap-3 hover:bg-neutral-50/70">
                  <button
                    type="button"
                    onClick={() => onToggleObligation(ob.id)}
                    aria-label={transmitted ? 'Reabrir obrigação' : 'Marcar como transmitida'}
                    className="mt-0.5 text-neutral-400 hover:text-teal-700 shrink-0"
                  >
                    {transmitted ? (
                      <CheckCircle2 className="w-5 h-5 text-teal-700" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          transmitted ? 'line-through text-neutral-400' : 'text-neutral-950'
                        }`}
                      >
                        {ob.title}
                      </span>
                      <span
                        className="text-[10px] font-semibold px-2 py-0.5 rounded border"
                        style={{
                          color: statusColor,
                          borderColor: `${statusColor}40`,
                          backgroundColor: `${statusColor}0F`,
                        }}
                      >
                        {ob.status}
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-neutral-100 text-neutral-600">
                        {ob.category}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                      <span className="font-mono text-neutral-700 tabular-nums">
                        Vence: {formatDateBR(ob.dueDate)}
                      </span>
                      <span>·</span>
                      <span className={toneColor}>{rel.label}</span>
                      <span>·</span>
                      <span>Comp.: {formatCompetenceBR(ob.competence)}</span>
                      {ob.amount !== undefined && (
                        <>
                          <span>·</span>
                          <span className="font-mono font-semibold text-neutral-800 tabular-nums">
                            {formatCurrencyBRL(ob.amount)}
                          </span>
                        </>
                      )}
                    </div>
                    {(ob.clientId || ob.protocol) && (
                      <div className="text-[11px] font-mono text-neutral-600 mt-1">
                        {ob.clientId ? clientMap.get(ob.clientId) : ''}
                        {ob.clientId && ob.protocol ? ' · ' : ''}
                        {ob.protocol ? `Recibo: ${ob.protocol}` : ''}
                      </div>
                    )}
                    {ob.notes && (
                      <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{ob.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(ob)}
                      aria-label="Editar obrigação"
                      className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteObligation(ob.id)}
                      aria-label="Remover obrigação"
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
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Editar obrigação' : 'Nova obrigação fiscal'}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-lg border border-neutral-200 shadow-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                {editing ? 'Editar obrigação' : 'Nova obrigação fiscal'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Fechar"
                className="p-1 rounded hover:bg-neutral-100 text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Obrigação / Guia *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: PGDAS-D, DCTFWeb, SPED Fiscal, eSocial..."
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Esfera</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ObligationCategory)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {OBLIGATION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Prioridade</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as ObligationPriority)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {OBLIGATION_PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ObligationStatus)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {OBLIGATION_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Competência *</label>
                  <input
                    type="month"
                    required
                    value={competence}
                    onChange={(e) => setCompetence(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Vencimento *</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Valor (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Empresa</label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    <option value="">Geral / Sem vínculo</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Protocolo / Recibo</label>
                  <input
                    type="text"
                    value={protocol}
                    onChange={(e) => setProtocol(e.target.value)}
                    placeholder="Número da transmissão"
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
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
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800"
                >
                  {editing ? 'Salvar alterações' : 'Adicionar obrigação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
