import React, { useMemo, useState } from 'react';
import {
  Building2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import type { LegalCase, LegalClient } from './types';

interface JuridicoClientsProps {
  clients: LegalClient[];
  cases: LegalCase[];
  onSaveClient: (item: LegalClient, isNew: boolean) => void;
  onDeleteClient: (id: string) => void;
}

interface ClientFormState {
  id: string;
  name: string;
  type: 'PF' | 'PJ';
  document: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  notes: string;
}

const emptyForm = (): ClientFormState => ({
  id: '',
  name: '',
  type: 'PF',
  document: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  notes: '',
});

export const JuridicoClients: React.FC<JuridicoClientsProps> = ({
  clients,
  cases,
  onSaveClient,
  onDeleteClient,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'PF' | 'PJ'>('ALL');
  const [editing, setEditing] = useState<ClientFormState | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const caseCountByClient = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cases) {
      if (c.clientId) {
        map.set(c.clientId, (map.get(c.clientId) ?? 0) + 1);
      }
    }
    return map;
  }, [cases]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((cl) => {
        if (typeFilter !== 'ALL' && cl.type !== typeFilter) return false;
        if (!q) return true;
        return (
          cl.name.toLowerCase().includes(q) ||
          (cl.document ?? '').toLowerCase().includes(q) ||
          (cl.email ?? '').toLowerCase().includes(q) ||
          (cl.city ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [clients, typeFilter, search]);

  const openCreate = () => {
    setFormError(null);
    setIsNew(true);
    setEditing(emptyForm());
  };

  const openEdit = (cl: LegalClient) => {
    setFormError(null);
    setIsNew(false);
    setEditing({
      id: cl.id,
      name: cl.name,
      type: cl.type,
      document: cl.document ?? '',
      email: cl.email ?? '',
      phone: cl.phone ?? '',
      city: cl.city ?? '',
      state: cl.state ?? '',
      notes: cl.notes ?? '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) {
      setFormError('Informe o nome ou razão social do cliente.');
      return;
    }
    const now = new Date().toISOString();
    const existing = !isNew ? clients.find((cl) => cl.id === editing.id) : undefined;
    onSaveClient(
      {
        id: isNew ? `cli_${Date.now()}` : editing.id,
        name,
        type: editing.type,
        document: editing.document.trim() || undefined,
        email: editing.email.trim() || undefined,
        phone: editing.phone.trim() || undefined,
        city: editing.city.trim() || undefined,
        state: editing.state.trim().toUpperCase().slice(0, 2) || undefined,
        notes: editing.notes.trim() || undefined,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      },
      isNew
    );
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900">
            Diretório de clientes
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {clients.filter((c) => c.type === 'PF').length} Pessoa Física ·{' '}
            {clients.filter((c) => c.type === 'PJ').length} Pessoa Jurídica
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1f242e] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-amber-400" />
          <span>Novo cliente</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-neutral-200 rounded-lg p-3 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, CPF/CNPJ, e-mail ou cidade..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200 focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600/30"
          />
        </div>
        <div
          role="tablist"
          aria-label="Tipo de cliente"
          className="inline-flex p-1 bg-neutral-100 rounded-md shrink-0 self-start sm:self-auto"
        >
          {[
            { id: 'ALL' as const, label: 'Todos' },
            { id: 'PF' as const, label: 'PF' },
            { id: 'PJ' as const, label: 'PJ' },
          ].map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  active
                    ? 'bg-white text-neutral-950 font-semibold shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-neutral-300 rounded-lg py-12 px-4 text-center">
          <Users className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-neutral-800">
            {clients.length === 0 ? 'Nenhum cliente cadastrado' : 'Nenhum cliente encontrado'}
          </p>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {clients.length === 0
              ? 'Adicione pessoas físicas ou jurídicas para vinculá-las aos processos, prazos e agenda.'
              : 'Altere os filtros para visualizar outros cadastros.'}
          </p>
          {clients.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cadastrar cliente</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((cl) => {
            const count = caseCountByClient.get(cl.id) ?? 0;
            const isPJ = cl.type === 'PJ';
            return (
              <div
                key={cl.id}
                className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between gap-3 hover:border-neutral-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                          isPJ
                            ? 'bg-slate-900 text-amber-400'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {isPJ ? (
                          <Building2 className="w-4 h-4" />
                        ) : (
                          <User className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-neutral-900 truncate">
                          {cl.name}
                        </h3>
                        <span className="text-[11px] font-medium text-neutral-500">
                          {isPJ ? 'Pessoa Jurídica' : 'Pessoa Física'}
                          {cl.document ? ` · ${cl.document}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(cl)}
                        title="Editar cliente"
                        aria-label="Editar cliente"
                        className="p-1.5 rounded text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteClient(cl.id)}
                        title="Excluir cliente"
                        aria-label="Excluir cliente"
                        className="p-1.5 rounded text-neutral-400 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-neutral-600">
                    {cl.email && (
                      <div className="flex items-center gap-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="truncate">{cl.email}</span>
                      </div>
                    )}
                    {cl.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="font-mono text-[11px] tabular-nums">{cl.phone}</span>
                      </div>
                    )}
                    {(cl.city || cl.state) && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span>
                          {[cl.city, cl.state].filter(Boolean).join(' — ')}
                        </span>
                      </div>
                    )}
                  </div>

                  {cl.notes && (
                    <p className="mt-2.5 pt-2.5 border-t border-neutral-100 text-[11px] text-neutral-500 line-clamp-2 leading-relaxed">
                      {cl.notes}
                    </p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-neutral-100 flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Processos vinculados</span>
                  <span className="font-mono font-semibold text-neutral-800 bg-neutral-100 px-2 py-0.5 rounded tabular-nums">
                    {count}
                  </span>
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
            aria-label={isNew ? 'Novo cliente' : 'Editar cliente'}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white rounded-lg border border-neutral-200 shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-display text-base font-semibold text-neutral-950">
                {isNew ? 'Novo cliente' : 'Editar cliente'}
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

              <div className="grid grid-cols-2 gap-2">
                {(['PF', 'PJ'] as const).map((tp) => {
                  const active = editing.type === tp;
                  return (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setEditing({ ...editing, type: tp })}
                      className={`py-2 px-3 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#1f242e] text-white border-[#1f242e]'
                          : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      {tp === 'PJ' ? (
                        <Building2 className="w-3.5 h-3.5" />
                      ) : (
                        <User className="w-3.5 h-3.5" />
                      )}
                      <span>{tp === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {editing.type === 'PJ' ? 'Razão social / Nome *' : 'Nome completo *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder={
                      editing.type === 'PJ'
                        ? 'Ex.: Construtora Horizonte Ltda.'
                        : 'Ex.: Helena Moreira'
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {editing.type === 'PJ' ? 'CNPJ' : 'CPF'}
                  </label>
                  <input
                    type="text"
                    value={editing.document}
                    onChange={(e) => setEditing({ ...editing, document: e.target.value })}
                    placeholder={
                      editing.type === 'PJ'
                        ? '00.000.000/0001-00'
                        : '000.000.000-00'
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={editing.phone}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                    placeholder="(11) 99999-0000"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={editing.email}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    placeholder="contato@cliente.com.br"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={editing.city}
                    onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                    placeholder="Ex.: São Paulo"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    UF
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={editing.state}
                    onChange={(e) =>
                      setEditing({ ...editing, state: e.target.value.toUpperCase() })
                    }
                    placeholder="SP"
                    className="w-full px-3 py-2 text-sm uppercase border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Observações
                  </label>
                  <textarea
                    rows={3}
                    value={editing.notes}
                    onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                    placeholder="Informações de atendimento, contrato ou contato alternativo..."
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
                  {isNew ? 'Cadastrar cliente' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
