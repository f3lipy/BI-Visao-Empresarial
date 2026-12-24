import React from 'react';
import { Download, FileJson, RotateCcw, X } from 'lucide-react';
import type { BIWorkspace, ColumnDef, DataRow } from '../types/bi';
import { exportRowsToCSV, exportWorkspaceToJSON } from '../utils/dataEngine';

interface ExportModalProps {
  workspace: BIWorkspace;
  filteredRows: DataRow[];
  columns: ColumnDef[];
  onClose: () => void;
  onResetDefault: () => void;
  isDemo?: boolean;
  canEdit?: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  workspace,
  filteredRows,
  columns,
  onClose,
  onResetDefault,
  isDemo = false,
  canEdit = true,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-neutral-900/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg border border-neutral-200 shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-neutral-900">
            Exportar Relatório
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <button
            type="button"
            onClick={() => {
              exportRowsToCSV(
                filteredRows,
                columns,
                `${workspace.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_filtrado.csv`
              );
              onClose();
            }}
            className="w-full p-3.5 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 text-left flex items-start gap-3 transition-colors"
          >
            <Download className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-neutral-900">
                Exportar dados filtrados (CSV)
              </div>
              <div className="text-xs text-neutral-500 mt-0.5">
                Baixa as {filteredRows.length.toLocaleString('pt-BR')} linhas atuais com separador ponto e vírgula, pronto para Excel.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              exportWorkspaceToJSON(workspace);
              onClose();
            }}
            className="w-full p-3.5 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 text-left flex items-start gap-3 transition-colors"
          >
            <FileJson className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-neutral-900">
                Salvar projeto completo (JSON)
              </div>
              <div className="text-xs text-neutral-500 mt-0.5">
                Inclui todas as tabelas, relacionamentos, páginas e configurações dos visuais.
              </div>
            </div>
          </button>

          {canEdit && (
            <div className="pt-3 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-md text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isDemo
                  ? 'Restaurar modelo de demonstração inicial'
                  : 'Limpar espaço de trabalho (começar em branco)'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
