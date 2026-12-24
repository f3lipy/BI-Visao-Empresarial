import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calculator,
  Download,
  Plus,
  Search,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import type { ColumnType, DataTable } from '../types/bi';
import {
  aggregateValues,
  exportRowsToCSV,
  formatCellValue,
  formatMetric,
  getColumnTypeLabel,
} from '../utils/dataEngine';

interface DataViewProps {
  tables: DataTable[];
  onAddCalculatedColumn: (
    tableId: string,
    label: string,
    formula: string,
    type: ColumnType
  ) => { error?: string };
  onOpenImport?: () => void;
  canEdit?: boolean;
}

export const DataView: React.FC<DataViewProps> = ({
  tables,
  onAddCalculatedColumn,
  onOpenImport,
  canEdit = true,
}) => {
  const [selectedTableId, setSelectedTableId] = useState<string>(tables[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [selectedColKey, setSelectedColKey] = useState<string | null>(null);

  // Calculated column builder state
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [calcLabel, setCalcLabel] = useState('');
  const [calcFormula, setCalcFormula] = useState('');
  const [calcType, setCalcType] = useState<ColumnType>('currency');
  const [calcError, setCalcError] = useState<string | null>(null);

  const activeTable = tables.find((t) => t.id === selectedTableId) ?? tables[0];

  const filteredRows = useMemo(() => {
    if (!activeTable) return [];
    const q = search.trim().toLowerCase();
    let list = q
      ? activeTable.rows.filter((row) =>
          activeTable.columns.some((col) =>
            String(row[col.key] ?? '')
              .toLowerCase()
              .includes(q)
          )
        )
      : activeTable.rows;

    if (sort) {
      list = [...list].sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sort.dir === 'asc' ? av - bv : bv - av;
        }
        return sort.dir === 'asc'
          ? String(av ?? '').localeCompare(String(bv ?? ''), 'pt-BR')
          : String(bv ?? '').localeCompare(String(av ?? ''), 'pt-BR');
      });
    }
    return list;
  }, [activeTable, search, sort]);

  const selectedColumn = activeTable?.columns.find((c) => c.key === selectedColKey) ?? null;

  const colStats = useMemo(() => {
    if (!activeTable || !selectedColumn) return null;
    const vals = filteredRows.map((r) => r[selectedColumn.key]);
    const nonNull = vals.filter((v) => v !== null && v !== undefined && v !== '').length;
    const distinct = new Set(vals.filter((v) => v !== null && v !== undefined && v !== '').map(String)).size;
    const isNumeric =
      selectedColumn.type === 'number' ||
      selectedColumn.type === 'currency' ||
      selectedColumn.type === 'percent';

    if (isNumeric) {
      return {
        isNumeric: true,
        count: nonNull,
        distinct,
        sum: aggregateValues(vals, 'sum'),
        avg: aggregateValues(vals, 'avg'),
        min: aggregateValues(vals, 'min'),
        max: aggregateValues(vals, 'max'),
      };
    }
    return { isNumeric: false, count: nonNull, distinct };
  }, [activeTable, selectedColumn, filteredRows]);

  const numericCols =
    activeTable?.columns.filter(
      (c) => c.type === 'number' || c.type === 'currency' || c.type === 'percent'
    ) ?? [];

  const handleSaveCalc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTable) return;
    const res = onAddCalculatedColumn(activeTable.id, calcLabel, calcFormula, calcType);
    if (res.error) {
      setCalcError(res.error);
      return;
    }
    setCalcLabel('');
    setCalcFormula('');
    setCalcError(null);
    setShowCalcModal(false);
  };

  if (!activeTable) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#F3F4F6] text-center px-6">
        <h2 className="font-display text-lg font-semibold text-neutral-900">
          Nenhuma tabela carregada
        </h2>
        <p className="text-sm text-neutral-500 mt-1 max-w-md">
          Importe seus arquivos CSV, TSV, JSON ou cole dados de uma planilha para visualizar e transformar as tabelas.
        </p>
        {canEdit && onOpenImport && (
          <button
            type="button"
            onClick={onOpenImport}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Obter dados
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-w-0 lg:min-h-0 bg-white">
      {/* Mobile / Tablet horizontal table switcher */}
      <div className="lg:hidden px-3 py-2 border-b border-neutral-200 bg-neutral-50 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {tables.map((t) => {
          const isActive = t.id === activeTable.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedTableId(t.id);
                setSort(null);
                setSelectedColKey(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs whitespace-nowrap shrink-0 border transition-colors ${
                isActive
                  ? 'bg-amber-50 border-amber-600 text-amber-950 font-semibold'
                  : 'bg-white border-neutral-200 text-neutral-700'
              }`}
            >
              <Table2 className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-700' : 'text-neutral-400'}`} />
              <span>{t.name}</span>
              <span className="font-mono text-[10px] text-neutral-400 tabular-nums">
                {t.rows.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Data Grid Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:min-h-0">
        {/* Compact Toolbar */}
        <div className="px-3 sm:px-5 py-3 border-b border-neutral-200 flex items-center justify-between gap-3 flex-wrap shrink-0 bg-white">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-neutral-900 truncate">
              {activeTable.name}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1.5">
              <span className="font-mono tabular-nums">
                {filteredRows.length.toLocaleString('pt-BR')} linhas
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{activeTable.columns.length} colunas</span>
              {activeTable.description && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline truncate">{activeTable.description}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto shrink-0">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar linhas..."
                className="pl-8 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-md w-full sm:w-48 focus:outline-none focus:border-amber-600"
              />
            </div>

            {canEdit && numericCols.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCalcError(null);
                  setShowCalcModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950 transition-colors whitespace-nowrap"
              >
                <Calculator className="w-3.5 h-3.5 text-amber-700" />
                <span>Nova coluna</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                exportRowsToCSV(
                  filteredRows,
                  activeTable.columns,
                  `${activeTable.name.toLowerCase()}.csv`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Selected Column Profile Strip */}
        {selectedColumn && colStats && (
          <div className="px-5 py-2 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between gap-4 text-xs shrink-0 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-semibold text-neutral-900">
                Coluna: {selectedColumn.label}
              </span>
              <span className="text-neutral-500">{getColumnTypeLabel(selectedColumn.type)}</span>
              {selectedColumn.formula && (
                <span className="font-mono text-[11px] text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  = {selectedColumn.formula}
                </span>
              )}
              <span aria-hidden="true" className="text-neutral-300">|</span>
              <span className="text-neutral-600">
                Preenchidos: <strong className="font-mono tabular-nums text-neutral-900">{colStats.count.toLocaleString('pt-BR')}</strong>
              </span>
              <span className="text-neutral-600">
                Distintos: <strong className="font-mono tabular-nums text-neutral-900">{colStats.distinct.toLocaleString('pt-BR')}</strong>
              </span>
              {colStats.isNumeric && (
                <>
                  <span className="text-neutral-600">
                    Soma:{' '}
                    <strong className="font-mono tabular-nums text-neutral-900">
                      {formatMetric(colStats.sum ?? 0, selectedColumn.type === 'currency' ? 'currency' : selectedColumn.type === 'percent' ? 'percent' : 'number')}
                    </strong>
                  </span>
                  <span className="text-neutral-600">
                    Média:{' '}
                    <strong className="font-mono tabular-nums text-neutral-900">
                      {formatMetric(colStats.avg ?? 0, selectedColumn.type === 'currency' ? 'currency' : selectedColumn.type === 'percent' ? 'percent' : 'number')}
                    </strong>
                  </span>
                  <span className="text-neutral-600">
                    Mín / Máx:{' '}
                    <strong className="font-mono tabular-nums text-neutral-900">
                      {formatMetric(colStats.min ?? 0, selectedColumn.type === 'currency' ? 'currency' : selectedColumn.type === 'percent' ? 'percent' : 'number')}
                      {' / '}
                      {formatMetric(colStats.max ?? 0, selectedColumn.type === 'currency' ? 'currency' : selectedColumn.type === 'percent' ? 'percent' : 'number')}
                    </strong>
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedColKey(null)}
              className="text-neutral-400 hover:text-neutral-700"
              title="Fechar resumo da coluna"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* High-Density Data Grid */}
        <div className="flex-1 overflow-x-auto lg:overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-neutral-50 sticky top-0 z-10 border-b border-neutral-200">
              <tr>
                <th className="w-10 px-2 py-2.5 text-center font-mono text-[11px] font-medium text-neutral-400 border-r border-neutral-200">
                  #
                </th>
                {activeTable.columns.map((col) => {
                  const isNumeric =
                    col.type === 'number' || col.type === 'currency' || col.type === 'percent';
                  const isSelectedCol = selectedColKey === col.key;
                  return (
                    <th
                      key={col.key}
                      onClick={() => setSelectedColKey(col.key)}
                      className={`px-3 py-2.5 border-r border-neutral-100 whitespace-nowrap cursor-pointer transition-colors ${
                        isSelectedCol ? 'bg-amber-50' : 'hover:bg-neutral-100'
                      } ${isNumeric ? 'text-right' : 'text-left'}`}
                    >
                      <div
                        className={`flex items-center gap-1.5 ${
                          isNumeric ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <span className="font-semibold text-neutral-800">{col.label}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSort((prev) =>
                              prev && prev.key === col.key
                                ? { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
                                : { key: col.key, dir: isNumeric ? 'desc' : 'asc' }
                            );
                          }}
                          title="Ordenar coluna"
                          className="p-0.5 rounded hover:bg-neutral-200 text-neutral-400 hover:text-neutral-800"
                        >
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[10px] font-normal text-neutral-400 mt-0.5">
                        {getColumnTypeLabel(col.type)}
                        {col.calculated ? ' · Calculada' : ''}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredRows.slice(0, 250).map((row, idx) => (
                <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                  <td className="px-2 py-2 text-center font-mono text-[11px] text-neutral-400 border-r border-neutral-100 tabular-nums">
                    {idx + 1}
                  </td>
                  {activeTable.columns.map((col) => {
                    const isNumeric =
                      col.type === 'number' || col.type === 'currency' || col.type === 'percent';
                    const isSelectedCol = selectedColKey === col.key;
                    return (
                      <td
                        key={col.key}
                        className={`px-3 py-2 border-r border-neutral-50 whitespace-nowrap ${
                          isSelectedCol ? 'bg-amber-50/40' : ''
                        } ${
                          isNumeric
                            ? 'text-right font-mono tabular-nums text-neutral-900'
                            : 'text-left text-neutral-700'
                        }`}
                      >
                        {formatCellValue(row[col.key], col.type)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRows.length === 0 && (
            <div className="py-16 text-center text-sm text-neutral-400">
              Nenhuma linha encontrada para "{search}".
            </div>
          )}
        </div>

        {/* Quiet Footer Summary */}
        <div className="px-5 py-2 border-t border-neutral-200 bg-neutral-50 text-xs text-neutral-500 flex items-center justify-between shrink-0">
          <span>
            Exibindo {Math.min(filteredRows.length, 250).toLocaleString('pt-BR')} de{' '}
            {filteredRows.length.toLocaleString('pt-BR')} registros
          </span>
          <span>Clique no cabeçalho de uma coluna para ver estatísticas rápidas</span>
        </div>
      </div>

      {/* Right Sidebar: Tables List (desktop lg+) */}
      <aside className="hidden lg:flex w-[228px] border-l border-neutral-200 bg-white flex-col shrink-0">
        <div className="h-10 px-3 border-b border-neutral-200 flex items-center shrink-0">
          <span className="font-display text-xs font-semibold text-neutral-900">Tabelas</span>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {tables.map((t) => {
            const isActive = t.id === activeTable.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTableId(t.id);
                  setSort(null);
                  setSelectedColKey(null);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-xs transition-colors ${
                  isActive
                    ? 'bg-amber-50 text-amber-950 font-semibold'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Table2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-amber-700' : 'text-neutral-400'
                    }`}
                  />
                  <span className="truncate">{t.name}</span>
                </span>
                <span className="font-mono text-[11px] text-neutral-400 tabular-nums shrink-0">
                  {t.rows.length}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Calculated Column Modal */}
      {showCalcModal && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCalc}
            className="bg-white rounded-lg border border-neutral-200 shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-neutral-900">
                Nova coluna calculada em {activeTable.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowCalcModal(false)}
                className="p-1 rounded text-neutral-400 hover:text-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Nome da coluna
                </label>
                <input
                  type="text"
                  required
                  value={calcLabel}
                  onChange={(e) => setCalcLabel(e.target.value)}
                  placeholder="Ex.: Ticket Médio Unitário"
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Fórmula aritmética
                </label>
                <input
                  type="text"
                  required
                  value={calcFormula}
                  onChange={(e) => setCalcFormula(e.target.value)}
                  placeholder="Ex.: [Receita] / [Quantidade]"
                  className="w-full px-3 py-2 text-xs font-mono border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                />
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  {numericCols.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCalcFormula((prev) => `${prev}[${c.key}]`)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono rounded border border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-amber-500 hover:text-amber-900"
                    >
                      <Plus className="w-2.5 h-2.5" />
                      {c.key}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Formato de exibição
                </label>
                <select
                  value={calcType}
                  onChange={(e) => setCalcType(e.target.value as ColumnType)}
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                >
                  <option value="currency">Moeda (R$)</option>
                  <option value="number">Número</option>
                  <option value="percent">Percentual</option>
                </select>
              </div>

              {calcError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                  {calcError}
                </p>
              )}
            </div>
            <div className="px-5 py-3 border-t border-neutral-200 bg-neutral-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCalcModal(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700"
              >
                Criar coluna
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
