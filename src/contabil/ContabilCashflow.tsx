import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  ENTRY_CATEGORIES_EXPENSE,
  ENTRY_CATEGORIES_INCOME,
  ENTRY_STATUSES,
  type AccountingClient,
  type EntryStatus,
  type EntryType,
  type FinancialEntry,
} from './types';
import { formatCurrencyBRL, formatDateBR, todayISO } from './utils';

interface ContabilCashflowProps {
  entries: FinancialEntry[];
  clients: AccountingClient[];
  onSaveEntry: (entry: FinancialEntry) => void;
  onToggleEntryPaid: (id: string) => void;
  onDeleteEntry: (id: string) => void;
}

export const ContabilCashflow: React.FC<ContabilCashflowProps> = ({
  entries,
  clients,
  onSaveEntry,
  onToggleEntryPaid,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | EntryType>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<FinancialEntry | null>(null);

  // Form state
  const [description, setDescription] = useState('');
  const [type, setType] = useState<EntryType>('Receita');
  const [category, setCategory] = useState(ENTRY_CATEGORIES_INCOME[0]);
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [status, setStatus] = useState<EntryStatus>('Pendente');
  const [clientId, setClientId] = useState('');
  const [notes, setNotes] = useState('');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);

  const summary = useMemo(() => {
    const received = entries
      .filter((e) => e.type === 'Receita' && e.status === 'Pago')
      .reduce((s, e) => s + e.amount, 0);
    const receivable = entries
      .filter((e) => e.type === 'Receita' && e.status !== 'Pago')
      .reduce((s, e) => s + e.amount, 0);
    const expenses = entries
      .filter((e) => e.type === 'Despesa')
      .reduce((s, e) => s + e.amount, 0);
    const totalIncome = received + receivable;
    return {
      received,
      receivable,
      expenses,
      net: totalIncome - expenses,
    };
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...entries]
      .filter((e) => (typeFilter === 'ALL' ? true : e.type === typeFilter))
      .filter((e) => (statusFilter === 'ALL' ? true : e.status === statusFilter))
      .filter((e) => {
        if (!q) return true;
        const clientName = e.clientId ? clientMap.get(e.clientId) ?? '' : '';
        return (
          e.description.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [entries, typeFilter, statusFilter, search, clientMap]);

  const openCreate = (presetType: EntryType = 'Receita') => {
    setEditing(null);
    setDescription('');
    setType(presetType);
    setCategory(
      presetType === 'Receita' ? ENTRY_CATEGORIES_INCOME[0] : ENTRY_CATEGORIES_EXPENSE[0]
    );
    setAmount('');
    setDueDate(todayISO());
    setStatus('Pendente');
    setClientId('');
    setNotes('');
    setShowModal(true);
  };

  const openEdit = (entry: FinancialEntry) => {
    setEditing(entry);
    setDescription(entry.description);
    setType(entry.type);
    setCategory(entry.category);
    setAmount(entry.amount.toFixed(2).replace('.', ','));
    setDueDate(entry.dueDate);
    setStatus(entry.status);
    setClientId(entry.clientId ?? '');
    setNotes(entry.notes ?? '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) return;
    const parsedAmt = Number(
      amount.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')
    );
    const validAmount = Number.isFinite(parsedAmt) && parsedAmt >= 0 ? parsedAmt : 0;
    const now = new Date().toISOString();

    onSaveEntry({
      id: editing?.id ?? `fe_${Date.now()}`,
      description: trimmed,
      type,
      category,
      amount: validAmount,
      dueDate,
      status,
      clientId: clientId || undefined,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    setShowModal(false);
  };

  const categories = type === 'Receita' ? ENTRY_CATEGORIES_INCOME : ENTRY_CATEGORIES_EXPENSE;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Financeiro e honorários
          </h2>
          <p className="text-xs text-neutral-500">
            Controle de recebimento de honorários mensais, receitas avulsas e despesas operacionais do escritório.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate('Receita')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo lançamento</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white border border-neutral-200 rounded-md p-4">
          <div className="text-xs text-neutral-500">Recebido</div>
          <div className="font-mono text-xl font-semibold text-teal-800 mt-1 tabular-nums">
            {formatCurrencyBRL(summary.received)}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-md p-4">
          <div className="text-xs text-neutral-500">A receber (pendente/vencido)</div>
          <div className="font-mono text-xl font-semibold text-amber-800 mt-1 tabular-nums">
            {formatCurrencyBRL(summary.receivable)}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-md p-4">
          <div className="text-xs text-neutral-500">Despesas</div>
          <div className="font-mono text-xl font-semibold text-rose-700 mt-1 tabular-nums">
            {formatCurrencyBRL(summary.expenses)}
          </div>
        </div>
        <div className="bg-[#132322] text-white rounded-md p-4">
          <div className="text-xs text-slate-300">Resultado líquido</div>
          <div className="font-mono text-xl font-semibold text-teal-300 mt-1 tabular-nums">
            {formatCurrencyBRL(summary.net)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-neutral-200 rounded-md p-3 flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar lançamento, categoria ou empresa..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200 focus:outline-none focus:border-teal-600"
          />
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <div className="inline-flex rounded-md border border-neutral-200 p-0.5 bg-neutral-50">
            {[
              { id: 'ALL' as const, label: 'Todos' },
              { id: 'Receita' as const, label: 'Receitas' },
              { id: 'Despesa' as const, label: 'Despesas' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrar por status"
            className="px-3 py-1.5 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700"
          >
            <option value="ALL">Todos os status</option>
            {ENTRY_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Wallet className="w-7 h-7 text-neutral-300 mx-auto" />
            <p className="text-xs text-neutral-500 mt-2">
              {entries.length === 0
                ? 'Nenhum lançamento financeiro cadastrado.'
                : 'Nenhum lançamento encontrado para os filtros selecionados.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {filtered.map((entry) => {
              const isIncome = entry.type === 'Receita';
              const isPaid = entry.status === 'Pago';
              const badgeClass =
                entry.status === 'Pago'
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : entry.status === 'Vencido'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200';
              return (
                <li key={entry.id} className="p-4 flex items-start gap-3 hover:bg-neutral-50/70">
                  <button
                    type="button"
                    onClick={() => onToggleEntryPaid(entry.id)}
                    aria-label={isPaid ? 'Reabrir lançamento' : 'Marcar como pago'}
                    className="mt-0.5 text-neutral-400 hover:text-teal-700 shrink-0"
                  >
                    {isPaid ? (
                      <CheckCircle2 className="w-5 h-5 text-teal-700" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isPaid ? 'text-neutral-600' : 'text-neutral-950'
                        }`}
                      >
                        {entry.description}
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${badgeClass}`}>
                        {entry.status}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 mt-0.5 flex flex-wrap gap-x-2">
                      <span>{entry.category}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        Venc.: {formatDateBR(entry.dueDate)}
                      </span>
                      {entry.clientId && (
                        <>
                          <span>·</span>
                          <span>{clientMap.get(entry.clientId) ?? 'Empresa'}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono text-sm font-semibold tabular-nums ${
                        isIncome ? 'text-teal-800' : 'text-rose-700'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {formatCurrencyBRL(entry.amount)}
                    </span>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(entry)}
                        aria-label="Editar lançamento"
                        className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label="Excluir lançamento"
                        className="p-1.5 rounded text-neutral-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
            aria-label={editing ? 'Editar lançamento' : 'Novo lançamento'}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-lg border border-neutral-200 shadow-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                {editing ? 'Editar lançamento' : 'Novo lançamento'}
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
              <div className="grid grid-cols-2 gap-2">
                {(['Receita', 'Despesa'] as const).map((t) => {
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setType(t);
                        setCategory(
                          t === 'Receita'
                            ? ENTRY_CATEGORIES_INCOME[0]
                            : ENTRY_CATEGORIES_EXPENSE[0]
                        );
                      }}
                      className={`py-2 px-3 rounded-md border text-xs font-semibold transition-colors ${
                        active
                          ? t === 'Receita'
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-rose-700 text-white border-rose-700'
                          : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Descrição *
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex.: Honorários mensais — Empresa X"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Valor (R$) *</label>
                  <input
                    type="text"
                    required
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
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EntryStatus)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {ENTRY_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Empresa (opcional)</label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                >
                  <option value="">Sem vínculo</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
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
                  {editing ? 'Salvar alterações' : 'Registrar lançamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
