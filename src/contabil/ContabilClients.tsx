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
  Users,
  X,
} from 'lucide-react';
import {
  CLIENT_STATUSES,
  TAX_REGIMES,
  type AccountingClient,
  type ClientStatus,
  type TaxObligation,
  type TaxRegime,
} from './types';
import { formatCurrencyBRL, REGIME_COLORS } from './utils';

interface ContabilClientsProps {
  clients: AccountingClient[];
  obligations: TaxObligation[];
  onSaveClient: (item: AccountingClient, isNew: boolean) => void;
  onDeleteClient: (id: string) => void;
}

interface ClientFormState {
  id: string;
  name: string;
  cnpj: string;
  regime: TaxRegime;
  activity: string;
  monthlyFee: string;
  status: ClientStatus;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  notes: string;
}

const emptyForm = (): ClientFormState => ({
  id: '',
  name: '',
  cnpj: '',
  regime: 'Simples Nacional',
  activity: '',
  monthlyFee: '',
  status: 'Ativo',
  contactName: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  notes: '',
});

export const ContabilClients: React.FC<ContabilClientsProps> = ({
  clients,
  obligations,
  onSaveClient,
  onDeleteClient,
}) => {
  const [search, setSearch] = useState('');
  const [regimeFilter, setRegimeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editing, setEditing] = useState<ClientFormState | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const pendingObsByClient = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of obligations) {
      if (o.clientId && o.status !== 'Transmitida') {
        map.set(o.clientId, (map.get(o.clientId) ?? 0) + 1);
      }
    }
    return map;
  }, [obligations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((cl) => {
        if (regimeFilter !== 'ALL' && cl.regime !== regimeFilter) return false;
        if (statusFilter !== 'ALL' && cl.status !== statusFilter) return false;
        if (!q) return true;
        return (
          cl.name.toLowerCase().includes(q) ||
          (cl.cnpj ?? '').toLowerCase().includes(q) ||
          (cl.activity ?? '').toLowerCase().includes(q) ||
          (cl.contactName ?? '').toLowerCase().includes(q) ||
          (cl.city ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [clients, regimeFilter, statusFilter, search]);

  const totalFees = useMemo(
    () => filtered.reduce((s, c) => s + (c.monthlyFee || 0), 0),
    [filtered]
  );

  const openCreate = () => {
    setFormError(null);
    setIsNew(true);
    setEditing(emptyForm());
  };

  const openEdit = (cl: AccountingClient) => {
    setFormError(null);
    setIsNew(false);
    setEditing({
      id: cl.id,
      name: cl.name,
      cnpj: cl.cnpj ?? '',
      regime: cl.regime,
      activity: cl.activity ?? '',
      monthlyFee: cl.monthlyFee ? cl.monthlyFee.toFixed(2).replace('.', ',') : '',
      status: cl.status,
      contactName: cl.contactName ?? '',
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
      setFormError('Informe a razão social ou nome da empresa.');
      return;
    }
    const parsedFee = Number(
      editing.monthlyFee.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')
    );
    const monthlyFee = Number.isFinite(parsedFee) && parsedFee >= 0 ? parsedFee : 0;
    const now = new Date().toISOString();
    const existing = !isNew ? clients.find((cl) => cl.id === editing.id) : undefined;

    onSaveClient(
      {
        id: isNew ? `ac_${Date.now()}` : editing.id,
        name,
        cnpj: editing.cnpj.trim() || undefined,
        regime: editing.regime,
        activity: editing.activity.trim() || undefined,
        monthlyFee,
        status: editing.status,
        contactName: editing.contactName.trim() || undefined,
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900">
            Carteira de empresas
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'empresa' : 'empresas'} · Honorários somados:{' '}
            <strong className="text-neutral-800">{formatCurrencyBRL(totalFees)}/mês</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#132322] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-teal-400" />
          <span>Nova empresa</span>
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
            placeholder="Buscar por razão social, CNPJ, atividade ou cidade..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200 focus:outline-none focus:border-teal-600"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <select
            value={regimeFilter}
            onChange={(e) => setRegimeFilter(e.target.value)}
            aria-label="Filtrar por regime tributário"
            className="px-3 py-2 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700"
          >
            <option value="ALL">Todos os regimes</option>
            {TAX_REGIMES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filtrar por status"
            className="px-3 py-2 text-xs rounded-md border border-neutral-200 bg-white text-neutral-700"
          >
            <option value="ALL">Todos os status</option>
            {CLIENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-neutral-300 rounded-lg py-12 px-4 text-center">
          <Users className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-neutral-800">
            {clients.length === 0 ? 'Nenhuma empresa cadastrada' : 'Nenhuma empresa encontrada'}
          </p>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {clients.length === 0
              ? 'Adicione as empresas atendidas com regime tributário, CNPJ e valor de honorário mensal.'
              : 'Ajuste os filtros ou o termo de busca.'}
          </p>
          {clients.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cadastrar empresa</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((cl) => {
            const regimeColor = REGIME_COLORS[cl.regime] ?? '#475569';
            const pendingCount = pendingObsByClient.get(cl.id) ?? 0;
            return (
              <div
                key={cl.id}
                className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between gap-3 hover:border-neutral-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-md bg-[#132322] text-teal-400 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-neutral-900 truncate">
                          {cl.name}
                        </h3>
                        <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                          {cl.cnpj || 'CNPJ não informado'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(cl)}
                        aria-label="Editar empresa"
                        className="p-1.5 rounded text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteClient(cl.id)}
                        aria-label="Excluir empresa"
                        className="p-1.5 rounded text-neutral-400 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded"
                      style={{
                        color: regimeColor,
                        backgroundColor: `${regimeColor}14`,
                      }}
                    >
                      {cl.regime}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded border border-neutral-200 bg-neutral-50 text-neutral-600">
                      {cl.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-neutral-600">
                    {cl.activity && (
                      <div className="text-neutral-700 font-medium truncate">{cl.activity}</div>
                    )}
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
                        <span>{[cl.city, cl.state].filter(Boolean).join(' — ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-neutral-100 flex items-center justify-between text-[11px]">
                  <div>
                    <span className="text-neutral-400 block">Honorário mensal</span>
                    <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                      {formatCurrencyBRL(cl.monthlyFee)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-neutral-400 block">Obrigações pendentes</span>
                    <span
                      className={`font-mono font-semibold px-2 py-0.5 rounded tabular-nums inline-block ${
                        pendingCount > 0
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-teal-50 text-teal-800'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isNew ? 'Nova empresa' : 'Editar empresa'}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-white rounded-lg border border-neutral-200 shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-display text-base font-semibold text-neutral-950">
                {isNew ? 'Nova empresa' : 'Editar empresa'}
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
                    Razão social / Nome fantasia *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="Ex.: Bella Mesa Alimentos Ltda."
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">CNPJ</label>
                  <input
                    type="text"
                    value={editing.cnpj}
                    onChange={(e) => setEditing({ ...editing, cnpj: e.target.value })}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Honorário mensal (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={editing.monthlyFee}
                    onChange={(e) => setEditing({ ...editing, monthlyFee: e.target.value })}
                    placeholder="0,00"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Regime tributário
                  </label>
                  <select
                    value={editing.regime}
                    onChange={(e) =>
                      setEditing({ ...editing, regime: e.target.value as TaxRegime })
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md bg-white"
                  >
                    {TAX_REGIMES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Status</label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as ClientStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md bg-white"
                  >
                    {CLIENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Atividade / CNAE principal
                  </label>
                  <input
                    type="text"
                    value={editing.activity}
                    onChange={(e) => setEditing({ ...editing, activity: e.target.value })}
                    placeholder="Ex.: Comércio varejista / Serviços de TI"
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Pessoa de contato
                  </label>
                  <input
                    type="text"
                    value={editing.contactName}
                    onChange={(e) => setEditing({ ...editing, contactName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md"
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
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={editing.email}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={editing.city}
                    onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">UF</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={editing.state}
                    onChange={(e) =>
                      setEditing({ ...editing, state: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3 py-2 text-sm uppercase border border-neutral-200 rounded-md"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Observações fiscais
                  </label>
                  <textarea
                    rows={2}
                    value={editing.notes}
                    onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md resize-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-md border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                >
                  {isNew ? 'Cadastrar empresa' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
