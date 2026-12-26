import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardCheck,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CLOSING_STEPS,
  type AccountingClient,
  type ClosingChecklist,
  type MonthlyClosing,
} from './types';
import {
  closingProgress,
  currentCompetence,
  formatCompetenceBR,
  REGIME_COLORS,
} from './utils';

interface ContabilClosingProps {
  closings: MonthlyClosing[];
  clients: AccountingClient[];
  onToggleStep: (closingId: string, key: keyof ClosingChecklist) => void;
  onGenerateForActiveClients: (competence: string) => void;
  onDeleteClosing: (closingId: string) => void;
  onUpdateNotes: (closingId: string, notes: string) => void;
}

export const ContabilClosing: React.FC<ContabilClosingProps> = ({
  closings,
  clients,
  onToggleStep,
  onGenerateForActiveClients,
  onDeleteClosing,
  onUpdateNotes,
}) => {
  const [competence, setCompetence] = useState(currentCompetence());
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const monthClosings = useMemo(
    () =>
      closings
        .filter((cl) => cl.competence === competence)
        .map((cl) => ({
          ...cl,
          client: clientMap.get(cl.clientId),
          progress: closingProgress(cl.checklist),
        }))
        .sort((a, b) => a.progress.percent - b.progress.percent),
    [closings, competence, clientMap]
  );

  const overall = useMemo(() => {
    if (monthClosings.length === 0) return { done: 0, total: 0, percent: 0, completedClients: 0 };
    const done = monthClosings.reduce((s, c) => s + c.progress.done, 0);
    const total = monthClosings.reduce((s, c) => s + c.progress.total, 0);
    const completedClients = monthClosings.filter((c) => c.progress.percent === 100).length;
    return {
      done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
      completedClients,
    };
  }, [monthClosings]);

  const missingActiveCount = useMemo(() => {
    const existing = new Set(monthClosings.map((c) => c.clientId));
    return clients.filter(
      (c) => (c.status === 'Ativo' || c.status === 'Implantação') && !existing.has(c.id)
    ).length;
  }, [clients, monthClosings]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Fechamento contábil mensal
          </h2>
          <p className="text-xs text-neutral-500">
            Acompanhe o checklist de conciliação, balancete, folha, fiscal e envio de relatórios por empresa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="month"
            value={competence}
            onChange={(e) => setCompetence(e.target.value)}
            aria-label="Selecionar competência"
            className="px-3 py-2 text-xs font-mono rounded-md border border-neutral-200 bg-white text-neutral-800"
          />
          <button
            type="button"
            onClick={() => onGenerateForActiveClients(competence)}
            disabled={clients.length === 0 || missingActiveCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              Gerar checklist
              {missingActiveCount > 0 ? ` (+${missingActiveCount})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Overall progress bar */}
      <div className="bg-white border border-neutral-200 rounded-md p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
          <span className="font-semibold text-neutral-900">
            Progresso geral — {formatCompetenceBR(competence)}
          </span>
          <span className="font-mono text-neutral-700 tabular-nums">
            {overall.completedClients}/{monthClosings.length} empresas encerradas ·{' '}
            <strong className="text-teal-800">{overall.percent}%</strong>
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-teal-600 transition-all"
            style={{ width: `${overall.percent}%` }}
          />
        </div>
      </div>

      {/* Closing cards */}
      {monthClosings.length === 0 ? (
        <div className="bg-white border border-dashed border-neutral-300 rounded-lg py-12 px-4 text-center">
          <ClipboardCheck className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-neutral-800">
            Nenhum fechamento aberto para {formatCompetenceBR(competence)}
          </p>
          <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
            {clients.length === 0
              ? 'Cadastre empresas primeiro na aba Clientes para gerar os checklists mensais.'
              : 'Clique em "Gerar checklist" para iniciar o fechamento das empresas ativas nesta competência.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {monthClosings.map((cl) => {
            const regimeColor = REGIME_COLORS[cl.client?.regime ?? ''] ?? '#475569';
            const isComplete = cl.progress.percent === 100;
            const isEditingNote = editingNoteId === cl.id;

            return (
              <div
                key={cl.id}
                className="bg-white border border-neutral-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-neutral-950 truncate">
                        {cl.client?.name ?? 'Empresa removida'}
                      </h3>
                      {cl.client?.regime && (
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded"
                          style={{
                            color: regimeColor,
                            backgroundColor: `${regimeColor}14`,
                          }}
                        >
                          {cl.client.regime}
                        </span>
                      )}
                      {isComplete && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                          Concluído
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-xs font-semibold text-neutral-800 tabular-nums">
                      {cl.progress.done}/{cl.progress.total} ({cl.progress.percent}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteClosing(cl.id)}
                      title="Remover fechamento"
                      aria-label="Remover fechamento"
                      className="p-1.5 rounded text-neutral-400 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Step chips */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {CLOSING_STEPS.map((step) => {
                    const checked = cl.checklist[step.key];
                    return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => onToggleStep(cl.id, step.key)}
                        className={`px-2.5 py-2 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors text-left ${
                          checked
                            ? 'bg-teal-50 border-teal-300 text-teal-900 font-semibold'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-teal-700 border-teal-700 text-white'
                              : 'bg-white border-neutral-300'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{step.short}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Notes inline editor */}
                <div className="pt-1 text-xs">
                  {isEditingNote ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Ex.: Aguardando extrato bancário do Itaú..."
                        className="flex-1 px-2.5 py-1.5 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-teal-600"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateNotes(cl.id, noteDraft.trim());
                            setEditingNoteId(null);
                          }}
                          className="px-3 py-1.5 rounded-md bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
                        >
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-2.5 py-1.5 rounded-md border border-neutral-200 text-xs text-neutral-600 hover:bg-neutral-50"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                      <span className="truncate">
                        {cl.notes ? `Nota: ${cl.notes}` : 'Sem observações registradas.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(cl.id);
                          setNoteDraft(cl.notes ?? '');
                        }}
                        className="text-teal-700 hover:text-teal-900 font-medium whitespace-nowrap shrink-0"
                      >
                        {cl.notes ? 'Editar nota' : 'Adicionar nota'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
