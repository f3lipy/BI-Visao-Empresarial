import React, { useRef, useState } from 'react';
import {
  ClipboardPaste,
  Database,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { BIWorkspace, DataTable } from '../types/bi';
import { createRetailWorkspace, createSaaSWorkspace } from '../data/sampleDatasets';
import { parseDelimitedText, parseJsonToTable } from '../utils/dataEngine';

interface ImportModalProps {
  isDemo?: boolean;
  onClose: () => void;
  onLoadWorkspace: (workspace: BIWorkspace) => void;
  onImportTable: (table: DataTable, replaceWorkspace: boolean) => void;
}

const PASTE_EXAMPLE = `Mes;Regiao;Categoria;Receita;Lucro;Quantidade
Jan;Sudeste;Informática;142000;48000;24
Jan;Sul;Mobiliário;68000;26500;18
Fev;Sudeste;Informática;165000;54900;28
Fev;Nordeste;Periféricos;42000;19800;52
Mar;Sudeste;Mobiliário;95000;38200;29
Mar;Sul;Informática;118000;41000;19`;

export const ImportModal: React.FC<ImportModalProps> = ({
  isDemo = false,
  onClose,
  onLoadWorkspace,
  onImportTable,
}) => {
  const [tab, setTab] = useState<'samples' | 'upload' | 'paste'>(isDemo ? 'samples' : 'upload');
  const [tableName, setTableName] = useState('Minha_Tabela');
  const [pastedText, setPastedText] = useState('');
  const [replaceWorkspace, setReplaceWorkspace] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DataTable | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      setTableName(baseName);
      const isJson = file.name.toLowerCase().endsWith('.json') || content.trim().startsWith('[');
      const result = isJson
        ? parseJsonToTable(content, baseName)
        : parseDelimitedText(content, baseName);
      if (result.error) {
        setError(result.error);
        setPreview(null);
      } else {
        setPreview(result.table);
      }
    };
    reader.onerror = () => {
      setError('Falha ao ler o arquivo selecionado.');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handlePreviewPaste = () => {
    setError(null);
    const text = pastedText.trim();
    const isJson = text.startsWith('[') || text.startsWith('{');
    const result = isJson
      ? parseJsonToTable(text, tableName)
      : parseDelimitedText(text, tableName);
    if (result.error) {
      setError(result.error);
      setPreview(null);
    } else {
      setPreview(result.table);
    }
  };

  const confirmImport = () => {
    if (!preview) return;
    onImportTable(preview, replaceWorkspace);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-900/45 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-lg border border-neutral-200 shadow-xl w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-neutral-900">
              Obter Dados
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {isDemo
                ? 'Carregue um modelo pronto, envie um arquivo CSV/JSON ou cole dados de planilhas.'
                : 'Envie um arquivo CSV, TSV ou JSON, ou cole dados copiados de planilhas.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Source Tabs */}
        <div className="px-4 sm:px-5 py-2.5 bg-neutral-50 border-b border-neutral-200 flex items-center gap-1 overflow-x-auto shrink-0">
          {isDemo && (
            <button
              type="button"
              onClick={() => {
                setTab('samples');
                setError(null);
                setPreview(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'samples'
                  ? 'bg-white text-neutral-950 shadow-sm border border-neutral-200'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Modelos prontos
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTab('upload');
              setError(null);
              setPreview(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'upload'
                ? 'bg-white text-neutral-950 shadow-sm border border-neutral-200'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Arquivo CSV / JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('paste');
              setError(null);
              setPreview(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'paste'
                ? 'bg-white text-neutral-950 shadow-sm border border-neutral-200'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Colar tabela
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isDemo && tab === 'samples' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  onLoadWorkspace(createRetailWorkspace());
                  onClose();
                }}
                className="text-left p-4 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-neutral-900 font-display font-semibold text-sm">
                  <FileSpreadsheet className="w-4 h-4 text-amber-700 shrink-0" />
                  Desempenho Comercial — Brasil
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Esquema estrela completo com vendas de 2026, produtos, clientes regionais e calendário trimestral.
                </p>
                <div className="text-[11px] text-neutral-500 pt-1">
                  4 tabelas · 2 páginas de relatório
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLoadWorkspace(createSaaSWorkspace());
                  onClose();
                }}
                className="text-left p-4 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-neutral-900 font-display font-semibold text-sm">
                  <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
                  Métricas SaaS & Recorrência
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Análise de MRR, ticket médio, assentos, planos, canais de aquisição e status das assinaturas.
                </p>
                <div className="text-[11px] text-neutral-500 pt-1">
                  3 tabelas · Painel recorrente
                </div>
              </button>
            </div>
          )}

          {tab === 'upload' && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-neutral-300 hover:border-amber-600 rounded-md p-8 text-center cursor-pointer transition-colors bg-neutral-50/60"
              >
                <Upload className="w-7 h-7 text-neutral-400 mx-auto mb-2" />
                <div className="text-sm font-medium text-neutral-900">
                  Clique para selecionar um arquivo CSV, TSV ou JSON
                </div>
                <div className="text-xs text-neutral-500 mt-1">
                  Detecta automaticamente separadores (; ou , ou tabulação) e formatos brasileiros.
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {tab === 'paste' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-neutral-700">
                  Nome da tabela
                </label>
                {isDemo && (
                  <button
                    type="button"
                    onClick={() => setPastedText(PASTE_EXAMPLE)}
                    className="text-xs text-amber-700 hover:text-amber-900 font-medium"
                  >
                    Inserir exemplo
                  </button>
                )}
              </div>
              <input
                type="text"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
              />
              <textarea
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Cole aqui linhas copiadas do Excel, Google Planilhas, CSV ou JSON..."
                className="w-full p-3 text-xs font-mono border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600 resize-y"
              />
              <button
                type="button"
                onClick={handlePreviewPaste}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50"
              >
                Analisar dados
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {preview && (
            <div className="space-y-3 pt-2 border-t border-neutral-200">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-semibold text-neutral-900">
                  Prévia: {preview.name}{' '}
                  <span className="font-normal text-neutral-500">
                    ({preview.rows.length.toLocaleString('pt-BR')} linhas · {preview.columns.length} colunas)
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceWorkspace}
                    onChange={(e) => setReplaceWorkspace(e.target.checked)}
                    className="rounded border-neutral-300 text-amber-600 focus:ring-amber-600"
                  />
                  Gerar novo painel automático com esta tabela
                </label>
              </div>
              <div className="overflow-auto max-h-44 border border-neutral-200 rounded">
                <table className="w-full text-[11px] border-collapse">
                  <thead className="bg-neutral-50 sticky top-0">
                    <tr>
                      {preview.columns.map((c) => (
                        <th
                          key={c.key}
                          className="px-2.5 py-1.5 text-left font-semibold text-neutral-700 border-b border-neutral-200 whitespace-nowrap"
                        >
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {preview.rows.slice(0, 6).map((row, i) => (
                      <tr key={i}>
                        {preview.columns.map((c) => (
                          <td
                            key={c.key}
                            className="px-2.5 py-1.5 text-neutral-600 whitespace-nowrap font-mono"
                          >
                            {String(row[c.key] ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {tab !== 'samples' && (
          <div className="px-5 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!preview}
              onClick={confirmImport}
              className="px-4 py-1.5 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-40 disabled:pointer-events-none"
            >
              Carregar dados
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
