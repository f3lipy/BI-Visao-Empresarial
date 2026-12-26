import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CaseStatus,
  LegalArea,
  LegalCase,
  LegalClient,
} from './types';
import { CASE_STATUSES, LEGAL_AREAS } from './types';
import {
  AREA_COLORS,
  formatCurrencyBRL,
  formatDateBR,
  STATUS_COLORS,
  todayISO,
} from './utils';

interface JuridicoCasesProps {
  cases: LegalCase[];
  clients: LegalClient[];
  onSaveCase: (item: LegalCase, isNew: boolean) => void;
  onDeleteCase: (id: string) => void;
  onAddCaseUpdate: (caseId: string, description: string, date: string) => void;
  onDeleteCaseUpdate: (caseId: string, updateId: string) => void;
}

interface CaseFormState {
  id: string;
  cnj: string;
  title: string;
  clientId: string;
  opposingParty: string;
  area: LegalArea;
  court: string;
  status: CaseStatus;
  value: string;
  responsible: string;
  notes: string;
}

const emptyForm = (): CaseFormState => ({
  id: '',
  cnj: '',
  title: '',
  clientId: '',
  opposingParty: '',
  area: 'Cível',
  court: '',
  status: 'Em andamento',
  value: '',
  responsible: '',
  notes: '',
});

export const JuridicoCases: React.FC<JuridicoCasesProps> = ({
  cases,
  clients,
  onSaveCase,
  onDeleteCase,
  onAddCaseUpdate,
  onDeleteCaseUpdate,
}) => {
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState<LegalArea | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<CaseStatus | 'ALL'>('ALL');
  const [editing, setEditing] = useState<CaseFormState | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Detail & timeline modal
  const [detailCaseId, setDetailCaseId] = useState<string | null>(null);
  const [updateDate, setUpdateDate] = useState(todayISO());
  const [updateText, setUpdateText] = useState('');

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cases
      .filter((c) => {
        if (areaFilter !== 'ALL' && c.area !== areaFilter) return false;
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        if (!q) return true;
        const clientName = c.clientId
          ? clientMap.get(c.clientId)?.name ?? ''
          : '';
        return (
          c.cnj.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q) ||
          (c.opposingParty ?? '').toLowerCase().includes(q) ||
          (c.court ?? '').toLowerCase().includes(q) ||
          (c.responsible ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [cases, areaFilter, statusFilter, search, clientMap]);

  const totalFilteredValue = useMemo(
    () => filtered.reduce((acc, c) => acc + (Number.isFinite(c.value) ? c.value : 0), 0),
    [filtered]
  );

  const detailCase = useMemo(
    () => (detailCaseId ? cases.find((c) => c.id === detailCaseId) ?? null : null),
    [cases, detailCaseId]
  );

  const openCreate = () => {
    setFormError(null);
    setIsNew(true);
    setEditing(emptyForm());
  };

  const openEdit = (c: LegalCase) => {
    setFormError(null);
    setIsNew(false);
    setEditing({
      id: c.id,
      cnj: c.cnj,
      title: c.title,
      clientId: c.clientId ?? '',
      opposingParty: c.opposingParty ?? '',
      area: c.area,
      court: c.court ?? '',
      status: c.status,
      value: c.value ? String(c.value) : '',
      responsible: c.responsible ?? '',
      notes: c.notes ?? '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const title = editing.title.trim();
    const cnj = editing.cnj.trim();
    if (!title) {
      setFormError('Informe o título ou objeto do processo.');
      return;
    }
    const parsedVal = Number(
      editing.value.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')
    );
    const value = Number.isFinite(parsedVal) && parsedVal >= 0 ? parsedVal : 0;
    const now = new Date().toISOString();
    const existing = !isNew ? cases.find((c) => c.id === editing.id) : undefined;

    onSaveCase(
      {
        id: isNew ? `case_${Date.now()}` : editing.id,
        cnj: cnj || 'Sem número CNJ',
        title,
        clientId: editing.clientId || undefined,
        opposingParty: editing.opposingParty.trim() || undefined,
        area: editing.area,
        court: editing.court.trim() || undefined,
        status: editing.status,
        value,
        responsible: editing.responsible.trim() || undefined,
        notes: editing.notes.trim() || undefined,
        updates: existing?.updates ?? [],
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      },
      isNew
    );
    setEditing(null);
  };

  const handleAddUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailCase || !updateText.trim()) return;
    onAddCaseUpdate(detailCase.id, updateText.trim(), updateDate || todayISO());
    setUpdateText('');
    setUpdateDate(todayISO());
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900">
            Processos judiciais
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'processo' : 'processos'} · Valor somado:{' '}
            <strong className="text-neutral-800">{formatCurrencyBRL(totalFilteredValue)}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1f242e] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-amber-400" />
          <span>Novo processo</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-neutral-200 rounded-lg p-3 flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por CNJ, título, cliente, parte contrária ou vara..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200 focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600/30"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as LegalArea | 'ALL')}
            aria-label="Filtrar por área jurídica"
            className="px-3 py-2 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700 focus:outline-none focus:border-amber-600"
          >
            <option value="ALL">Todas as áreas</option>
            {LEGAL_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CaseStatus | 'ALL')}
            aria-label="Filtrar por status"
            className="px-3 py-2 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700 focus:outline-none focus:border-amber-600"
          >
            <option value="ALL">Todos os status</option>
            {CASE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-neutral-300 rounded-lg py-12 px-4 text-center">
          <Briefcase className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-neutral-800">
            {cases.length === 0 ? 'Nenhum processo cadastrado' : 'Nenhum processo encontrado'}
          </p>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {cases.length === 0
              ? 'Cadastre seu primeiro processo com número CNJ, cliente, vara e histórico de andamentos.'
              : 'Ajuste os filtros ou o termo de busca para visualizar outros processos.'}
          </p>
          {cases.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cadastrar processo</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((c) => {
            const client = c.clientId ? clientMap.get(c.clientId) : undefined;
            const areaColor = AREA_COLORS[c.area] ?? '#475569';
            const statusColor = STATUS_COLORS[c.status] ?? '#64748B';
            return (
              <div
                key={c.id}
                className="bg-white border border-neutral-200 rounded-lg p-4 hover:border-neutral-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded tabular-nums">
                        {c.cnj}
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded"
                        style={{
                          color: areaColor,
                          backgroundColor: `${areaColor}14`,
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: areaColor }}
                        />
                        {c.area}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border"
                        style={{
                          color: statusColor,
                          borderColor: `${statusColor}40`,
                          backgroundColor: `${statusColor}0D`,
                        }}
                      >
                        {c.status}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailCaseId(c.id)}
                      className="mt-2 text-left group inline-flex items-center gap-1.5 max-w-full"
                    >
                      <h3 className="text-sm font-semibold text-neutral-900 group-hover:text-amber-800 transition-colors truncate">
                        {c.title}
                      </h3>
                      <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-amber-700 shrink-0" />
                    </button>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
                      {client && (
                        <span>
                          <strong className="text-neutral-700 font-medium">Cliente:</strong>{' '}
                          {client.name}
                        </span>
                      )}
                      {c.opposingParty && (
                        <span>
                          <strong className="text-neutral-700 font-medium">Parte contrária:</strong>{' '}
                          {c.opposingParty}
                        </span>
                      )}
                      {c.court && (
                        <span>
                          <strong className="text-neutral-700 font-medium">Juízo:</strong>{' '}
                          {c.court}
                        </span>
                      )}
                      {c.responsible && (
                        <span>
                          <strong className="text-neutral-700 font-medium">Responsável:</strong>{' '}
                          {c.responsible}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex sm:items-center justify-between lg:flex-col lg:items-end gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-100">
                    <div className="text-left lg:text-right">
                      <div className="text-[11px] text-neutral-400">Valor da causa</div>
                      <div className="font-mono text-sm font-semibold text-neutral-900 tabular-nums">
                        {formatCurrencyBRL(c.value)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailCaseId(c.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 bg-white text-[11px] font-medium text-neutral-700 hover:border-amber-600 hover:text-amber-900 transition-colors whitespace-nowrap"
                      >
                        <Clock className="w-3 h-3" />
                        <span>Andamentos ({c.updates.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        title="Editar processo"
                        aria-label="Editar processo"
                        className="p-1.5 rounded-md border border-neutral-200 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (detailCaseId === c.id) setDetailCaseId(null);
                          onDeleteCase(c.id);
                        }}
                        title="Excluir processo"
                        aria-label="Excluir processo"
                        className="p-1.5 rounded-md border border-neutral-200 text-neutral-500 hover:text-red-700 hover:bg-red-50 hover:border-red-200 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isNew ? 'Novo processo' : 'Editar processo'}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-white rounded-lg border border-neutral-200 shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-display text-base font-semibold text-neutral-950">
                {isNew ? 'Novo processo' : 'Editar processo'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Fechar"
                className="p-1 rounded hover:bg-neutral-100 text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Título / Objeto da ação *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Ex.: Ação de Cobrança — Contrato de Obra"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Número CNJ
                  </label>
                  <input
                    type="text"
                    value={editing.cnj}
                    onChange={(e) => setEditing({ ...editing, cnj: e.target.value })}
                    placeholder="0000000-00.2025.8.26.0100"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Valor da causa (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={editing.value}
                    onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                    placeholder="0,00"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Área jurídica
                  </label>
                  <select
                    value={editing.area}
                    onChange={(e) =>
                      setEditing({ ...editing, area: e.target.value as LegalArea })
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md bg-white focus:outline-none focus:border-amber-600"
                  >
                    {LEGAL_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Status
                  </label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as CaseStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md bg-white focus:outline-none focus:border-amber-600"
                  >
                    {CASE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Cliente
                  </label>
                  <select
                    value={editing.clientId}
                    onChange={(e) => setEditing({ ...editing, clientId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md bg-white focus:outline-none focus:border-amber-600"
                  >
                    <option value="">Sem vínculo</option>
                    {clients.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Parte contrária
                  </label>
                  <input
                    type="text"
                    value={editing.opposingParty}
                    onChange={(e) =>
                      setEditing({ ...editing, opposingParty: e.target.value })
                    }
                    placeholder="Nome da outra parte"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Vara / Tribunal
                  </label>
                  <input
                    type="text"
                    value={editing.court}
                    onChange={(e) => setEditing({ ...editing, court: e.target.value })}
                    placeholder="Ex.: 12ª Vara Cível — SP"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Advogado responsável
                  </label>
                  <input
                    type="text"
                    value={editing.responsible}
                    onChange={(e) =>
                      setEditing({ ...editing, responsible: e.target.value })
                    }
                    placeholder="Ex.: Dra. Camila Duarte"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Observações estratégicas
                  </label>
                  <textarea
                    rows={3}
                    value={editing.notes}
                    onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                    placeholder="Resumo do caso, tese principal ou próximos passos..."
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-md border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                >
                  {isNew ? 'Cadastrar processo' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail & Timeline Modal */}
      {detailCase && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setDetailCaseId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detalhes e andamentos do processo"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-white rounded-lg border border-neutral-200 shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
              <div className="min-w-0">
                <div className="font-mono text-[11px] text-neutral-500 tabular-nums">
                  {detailCase.cnj}
                </div>
                <h3 className="font-display text-base font-semibold text-neutral-950 mt-0.5">
                  {detailCase.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailCaseId(null)}
                aria-label="Fechar"
                className="p-1 rounded hover:bg-neutral-100 text-neutral-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3 bg-neutral-50 border border-neutral-200 rounded-md p-3.5 text-xs">
                <div>
                  <span className="text-neutral-400 block">Área</span>
                  <span className="font-semibold text-neutral-800">{detailCase.area}</span>
                </div>
                <div>
                  <span className="text-neutral-400 block">Status</span>
                  <span className="font-semibold text-neutral-800">{detailCase.status}</span>
                </div>
                <div>
                  <span className="text-neutral-400 block">Valor da causa</span>
                  <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                    {formatCurrencyBRL(detailCase.value)}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block">Cliente</span>
                  <span className="font-medium text-neutral-800 truncate block">
                    {detailCase.clientId
                      ? clientMap.get(detailCase.clientId)?.name ?? '—'
                      : '—'}
                  </span>
                </div>
                {detailCase.court && (
                  <div className="col-span-2">
                    <span className="text-neutral-400 block">Vara / Tribunal</span>
                    <span className="font-medium text-neutral-800">{detailCase.court}</span>
                  </div>
                )}
              </div>

              {detailCase.notes && (
                <div>
                  <h4 className="text-xs font-semibold text-neutral-700 mb-1">
                    Observações
                  </h4>
                  <p className="text-xs text-neutral-600 leading-relaxed whitespace-pre-wrap">
                    {detailCase.notes}
                  </p>
                </div>
              )}

              {/* Add new update */}
              <form
                onSubmit={handleAddUpdate}
                className="border border-neutral-200 rounded-md p-3.5 bg-amber-50/40 space-y-2.5"
              >
                <h4 className="text-xs font-semibold text-neutral-900">
                  Registrar novo andamento
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2">
                  <input
                    type="date"
                    value={updateDate}
                    onChange={(e) => setUpdateDate(e.target.value)}
                    aria-label="Data do andamento"
                    className="px-2.5 py-2 text-xs bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                  <input
                    type="text"
                    required
                    value={updateText}
                    onChange={(e) => setUpdateText(e.target.value)}
                    placeholder="Ex.: Protocolo de petição intermediária..."
                    className="px-3 py-2 text-xs bg-white border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar andamento</span>
                  </button>
                </div>
              </form>

              {/* Timeline list */}
              <div>
                <h4 className="text-xs font-semibold text-neutral-800 mb-2.5">
                  Linha do tempo ({detailCase.updates.length})
                </h4>
                {detailCase.updates.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-4 text-center border border-dashed border-neutral-200 rounded-md">
                    Nenhum andamento registrado ainda.
                  </p>
                ) : (
                  <ol className="relative border-l-2 border-neutral-200 ml-2 space-y-3 pl-4">
                    {[...detailCase.updates]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((u) => (
                        <li key={u.id} className="relative">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 border-2 border-white absolute -left-[22px] top-1" />
                          <div className="flex items-start justify-between gap-2 bg-white border border-neutral-200 rounded-md p-2.5">
                            <div className="min-w-0">
                              <div className="font-mono text-[11px] font-medium text-amber-800 tabular-nums">
                                {formatDateBR(u.date)}
                              </div>
                              <p className="text-xs text-neutral-800 mt-0.5 leading-relaxed">
                                {u.description}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteCaseUpdate(detailCase.id, u.id)}
                              title="Remover andamento"
                              aria-label="Remover andamento"
                              className="p-1 rounded text-neutral-400 hover:text-red-700 hover:bg-red-50 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
