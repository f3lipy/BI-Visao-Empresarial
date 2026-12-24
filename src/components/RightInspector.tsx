import React, { useState } from 'react';
import {
  Activity,
  BarChart2,
  BarChartHorizontal,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Filter,
  LineChart,
  PanelRightClose,
  PanelRightOpen,
  PieChart,
  Plus,
  ScatterChart,
  Search,
  Table2,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  AggregationType,
  ColumnDef,
  DataTable,
  NumberFormat,
  VisualColSpan,
  VisualConfig,
  VisualHeight,
  VisualType,
} from '../types/bi';
import { CHART_PALETTE, getColumnTypeLabel } from '../utils/dataEngine';

interface RightInspectorProps {
  tables: DataTable[];
  columns: (ColumnDef & { tableId: string; tableName: string; qualifiedKey: string })[];
  selectedVisual: VisualConfig | null;
  onUpdateVisual: (visualId: string, patch: Partial<VisualConfig>) => void;
  onCreateVisualOfType: (type: VisualType) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const VISUAL_TYPES: { type: VisualType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: 'bar', label: 'Colunas', icon: BarChart2 },
  { type: 'horizontalBar', label: 'Barras', icon: BarChartHorizontal },
  { type: 'line', label: 'Linha', icon: LineChart },
  { type: 'area', label: 'Área', icon: TrendingUp },
  { type: 'donut', label: 'Rosca', icon: PieChart },
  { type: 'scatter', label: 'Dispersão', icon: ScatterChart },
  { type: 'kpi', label: 'Cartão KPI', icon: CreditCard },
  { type: 'table', label: 'Tabela', icon: Table2 },
  { type: 'slicer', label: 'Filtro', icon: Filter },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  tables,
  columns,
  selectedVisual,
  onUpdateVisual,
  onCreateVisualOfType,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const [isVizOpen, setIsVizOpen] = useState(true);
  const [isDataOpen, setIsDataOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'viz' | 'data'>('viz');
  const [fieldSearch, setFieldSearch] = useState('');
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(tables.map((t) => [t.id, true]))
  );

  const numericCols = columns.filter(
    (c) => c.type === 'number' || c.type === 'currency' || c.type === 'percent'
  );
  const query = fieldSearch.trim().toLowerCase();

  const toggleTable = (id: string) => {
    setExpandedTables((prev) => ({ ...prev, [id]: prev[id] === false ? true : false }));
  };

  const handleFieldClick = (col: ColumnDef) => {
    if (!selectedVisual) return;
    if (selectedVisual.type === 'table') {
      const current = selectedVisual.tableColumns ?? columns.slice(0, 7).map((c) => c.key);
      const exists = current.includes(col.key);
      const next = exists ? current.filter((k) => k !== col.key) : [...current, col.key];
      if (next.length > 0) {
        onUpdateVisual(selectedVisual.id, { tableColumns: next });
      }
      return;
    }

    const isNumeric = col.type === 'number' || col.type === 'currency' || col.type === 'percent';
    if (selectedVisual.type === 'kpi') {
      onUpdateVisual(selectedVisual.id, {
        yField: col.key,
        aggregation: isNumeric ? 'sum' : 'count',
        format: col.type === 'currency' ? 'currency' : col.type === 'percent' ? 'percent' : 'number',
      });
    } else if (isNumeric && selectedVisual.type !== 'slicer') {
      onUpdateVisual(selectedVisual.id, {
        yField: col.key,
        format: col.type === 'currency' ? 'currency' : col.type === 'percent' ? 'percent' : 'number',
      });
    } else {
      onUpdateVisual(selectedVisual.id, { xField: col.key });
    }
  };

  const handleCreateVisual = (type: VisualType) => {
    onCreateVisualOfType(type);
    onCloseMobile?.();
  };

  return (
    <>
      {/* Desktop Dual-Pane Sidebars (lg+) */}
      <aside className="hidden lg:flex h-full shrink-0 bg-white border-l border-neutral-200">
        {/* Visualizações Panel */}
        {isVizOpen ? (
        <div className="w-[248px] flex flex-col border-r border-neutral-200 min-h-0">
          <div className="h-10 px-3 border-b border-neutral-200 flex items-center justify-between shrink-0">
            <span className="font-display text-xs font-semibold text-neutral-900">
              Visualizações
            </span>
            <button
              type="button"
              onClick={() => setIsVizOpen(false)}
              title="Recolher painel de visualizações"
              className="p-1 rounded text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {/* Chart Type Selector */}
            <div>
              <div className="text-[11px] font-medium text-neutral-500 mb-2">
                {selectedVisual ? 'Tipo do visual selecionado' : 'Inserir novo visual'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {VISUAL_TYPES.map((vt) => {
                  const Icon = vt.icon;
                  const active = selectedVisual?.type === vt.type;
                  return (
                    <button
                      key={vt.type}
                      type="button"
                      onClick={() => {
                        if (selectedVisual) {
                          const patch: Partial<VisualConfig> = { type: vt.type };
                          if (vt.type === 'kpi' && !selectedVisual.yField && numericCols[0]) {
                            patch.yField = numericCols[0].key;
                          }
                          if (vt.type === 'scatter' && !selectedVisual.y2Field && numericCols[1]) {
                            patch.y2Field = numericCols[1].key;
                          }
                          if (vt.type === 'table' && !selectedVisual.tableColumns) {
                            patch.tableColumns = columns.slice(0, 7).map((c) => c.key);
                          }
                          onUpdateVisual(selectedVisual.id, patch);
                        } else {
                          onCreateVisualOfType(vt.type);
                        }
                      }}
                      className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded border text-[11px] transition-colors ${
                        active
                          ? 'bg-amber-50 border-amber-600 text-amber-900 font-semibold'
                          : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300'
                      }`}
                      title={selectedVisual ? `Converter para ${vt.label}` : `Adicionar ${vt.label}`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate max-w-full">{vt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedVisual ? (
              <div className="space-y-3 pt-3 border-t border-neutral-100">
                {/* Title */}
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                    Título
                  </label>
                  <input
                    type="text"
                    value={selectedVisual.title}
                    onChange={(e) => onUpdateVisual(selectedVisual.id, { title: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                  />
                </div>

                {/* Subtitle */}
                <div>
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                    Subtítulo (opcional)
                  </label>
                  <input
                    type="text"
                    value={selectedVisual.subtitle ?? ''}
                    onChange={(e) => onUpdateVisual(selectedVisual.id, { subtitle: e.target.value })}
                    placeholder="Ex.: Clique para filtrar"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                  />
                </div>

                {/* Category / X Axis */}
                {selectedVisual.type !== 'kpi' && (
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                      {selectedVisual.type === 'slicer'
                        ? 'Campo do filtro'
                        : selectedVisual.type === 'table'
                        ? 'Campo de filtro ao clicar'
                        : 'Eixo X / Categoria'}
                    </label>
                    <select
                      value={selectedVisual.xField ?? ''}
                      onChange={(e) =>
                        onUpdateVisual(selectedVisual.id, { xField: e.target.value || undefined })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                    >
                      <option value="">Selecionar campo...</option>
                      {columns.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label} ({c.tableName})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Primary Value / Y Axis */}
                {selectedVisual.type !== 'slicer' && selectedVisual.type !== 'table' && (
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                      {selectedVisual.type === 'scatter' ? 'Valor Eixo X' : 'Valor / Métrica'}
                    </label>
                    <select
                      value={selectedVisual.yField ?? ''}
                      onChange={(e) => {
                        const col = columns.find((c) => c.key === e.target.value);
                        onUpdateVisual(selectedVisual.id, {
                          yField: e.target.value || undefined,
                          format:
                            col?.type === 'currency'
                              ? 'currency'
                              : col?.type === 'percent'
                              ? 'percent'
                              : selectedVisual.format,
                        });
                      }}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                    >
                      <option value="">Contagem de linhas</option>
                      {columns.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Secondary Value for Scatter */}
                {selectedVisual.type === 'scatter' && (
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                      Valor Eixo Y
                    </label>
                    <select
                      value={selectedVisual.y2Field ?? ''}
                      onChange={(e) =>
                        onUpdateVisual(selectedVisual.id, { y2Field: e.target.value || undefined })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                    >
                      <option value="">Selecionar métrica...</option>
                      {numericCols.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Aggregation & Format */}
                {selectedVisual.type !== 'slicer' && selectedVisual.type !== 'table' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Agregação
                      </label>
                      <select
                        value={selectedVisual.aggregation}
                        onChange={(e) =>
                          onUpdateVisual(selectedVisual.id, {
                            aggregation: e.target.value as AggregationType,
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                      >
                        <option value="sum">Soma</option>
                        <option value="avg">Média</option>
                        <option value="count">Contagem</option>
                        <option value="distinct">Distintos</option>
                        <option value="min">Mínimo</option>
                        <option value="max">Máximo</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Formato
                      </label>
                      <select
                        value={selectedVisual.format}
                        onChange={(e) =>
                          onUpdateVisual(selectedVisual.id, {
                            format: e.target.value as NumberFormat,
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                      >
                        <option value="currency">Moeda (R$)</option>
                        <option value="number">Número</option>
                        <option value="compact">Compacto</option>
                        <option value="percent">Percentual</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Sort & Top N */}
                {['bar', 'horizontalBar', 'line', 'area', 'donut'].includes(selectedVisual.type) && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Ordenação
                      </label>
                      <select
                        value={selectedVisual.sortBy ?? 'valueDesc'}
                        onChange={(e) =>
                          onUpdateVisual(selectedVisual.id, {
                            sortBy: e.target.value as VisualConfig['sortBy'],
                          })
                        }
                        className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                      >
                        <option value="valueDesc">Maior → Menor</option>
                        <option value="valueAsc">Menor → Maior</option>
                        <option value="labelAsc">A → Z</option>
                        <option value="natural">Cronológica</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Limite (Top N)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={selectedVisual.topN ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onUpdateVisual(selectedVisual.id, {
                            topN: val > 0 ? val : undefined,
                          });
                        }}
                        placeholder="Todos"
                        className="w-full px-2 py-1.5 text-xs bg-white border border-neutral-200 rounded font-mono tabular-nums focus:outline-none focus:border-amber-600"
                      />
                    </div>
                  </div>
                )}

                {/* Size Controls */}
                <div className="pt-2 border-t border-neutral-100">
                  <label className="block text-[11px] font-medium text-neutral-600 mb-1.5">
                    Largura no painel
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {([3, 4, 6, 8, 12] as VisualColSpan[]).map((span) => (
                      <button
                        key={span}
                        type="button"
                        onClick={() => onUpdateVisual(selectedVisual.id, { colSpan: span })}
                        className={`py-1 text-[11px] font-mono rounded border transition-colors ${
                          selectedVisual.colSpan === span
                            ? 'bg-amber-600 border-amber-600 text-white font-semibold'
                            : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        {Math.round((span / 12) * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                {selectedVisual.type !== 'kpi' && selectedVisual.type !== 'slicer' && (
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1.5">
                      Altura
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {([
                        { id: 'sm', label: 'Compacto' },
                        { id: 'md', label: 'Padrão' },
                        { id: 'lg', label: 'Alto' },
                      ] as { id: VisualHeight; label: string }[]).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onUpdateVisual(selectedVisual.id, { height: h.id })}
                          className={`py-1 text-[11px] rounded border transition-colors ${
                            selectedVisual.height === h.id
                              ? 'bg-amber-50 border-amber-600 text-amber-900 font-semibold'
                              : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Color Picker */}
                {selectedVisual.type !== 'donut' && selectedVisual.type !== 'table' && (
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1.5">
                      Cor da série
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {CHART_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateVisual(selectedVisual.id, { color: hex })}
                          aria-label={`Selecionar cor ${hex}`}
                          className={`w-6 h-6 rounded border transition-transform ${
                            selectedVisual.color === hex
                              ? 'border-neutral-900 scale-110 ring-1 ring-neutral-900/30'
                              : 'border-white hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Data Labels Toggle */}
                {(selectedVisual.type === 'bar' || selectedVisual.type === 'horizontalBar') && (
                  <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedVisual.showLabels)}
                      onChange={(e) =>
                        onUpdateVisual(selectedVisual.id, { showLabels: e.target.checked })
                      }
                      className="rounded border-neutral-300 text-amber-600 focus:ring-amber-600"
                    />
                    <span className="text-xs text-neutral-700">Exibir rótulos de dados</span>
                  </label>
                )}
              </div>
            ) : (
              <div className="pt-3 border-t border-neutral-100 text-xs text-neutral-500 leading-relaxed">
                Clique em qualquer visual no relatório para ajustar seus campos, agregação, cor e dimensões, ou escolha um tipo acima para criar um novo.
              </div>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsVizOpen(true)}
          title="Abrir painel de visualizações"
          className="w-9 border-r border-neutral-200 flex flex-col items-center py-3 gap-3 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
        >
          <PanelRightOpen className="w-4 h-4" />
          <span className="text-[11px] font-medium [writing-mode:vertical-rl] rotate-180">
            Visualizações
          </span>
        </button>
      )}

      {/* Dados (Fields Tree) Panel */}
      {isDataOpen ? (
        <div className="w-[216px] flex flex-col min-h-0">
          <div className="h-10 px-3 border-b border-neutral-200 flex items-center justify-between shrink-0">
            <span className="font-display text-xs font-semibold text-neutral-900">Dados</span>
            <button
              type="button"
              onClick={() => setIsDataOpen(false)}
              title="Recolher painel de dados"
              className="p-1 rounded text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2.5 border-b border-neutral-100 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fieldSearch}
                onChange={(e) => setFieldSearch(e.target.value)}
                placeholder="Pesquisar campos..."
                className="w-full pl-8 pr-2 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {tables.length === 0 && (
              <p className="px-2 py-4 text-xs text-neutral-400 text-center leading-relaxed">
                Nenhuma tabela importada ainda.
              </p>
            )}
            {tables.map((table) => {
              const filteredCols = table.columns.filter(
                (c) =>
                  !query ||
                  c.label.toLowerCase().includes(query) ||
                  c.key.toLowerCase().includes(query)
              );
              if (query && filteredCols.length === 0) return null;
              const isExpanded = expandedTables[table.id] !== false;

              return (
                <div key={table.id}>
                  <button
                    type="button"
                    onClick={() => toggleTable(table.id)}
                    className="w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded text-left text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    )}
                    <Table2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span className="truncate">{table.name}</span>
                  </button>

                  {isExpanded && (
                    <div className="ml-3 pl-2 border-l border-neutral-100 space-y-0.5 mt-0.5">
                      {filteredCols.map((col) => {
                        const isNumeric =
                          col.type === 'number' || col.type === 'currency' || col.type === 'percent';
                        const isBound =
                          selectedVisual?.xField === col.key ||
                          selectedVisual?.yField === col.key ||
                          selectedVisual?.y2Field === col.key ||
                          (selectedVisual?.type === 'table' &&
                            selectedVisual.tableColumns?.includes(col.key));

                        return (
                          <button
                            key={`${table.id}_${col.key}`}
                            type="button"
                            disabled={!selectedVisual}
                            onClick={() => handleFieldClick(col)}
                            title={
                              selectedVisual
                                ? `Vincular "${col.label}" ao visual selecionado (${getColumnTypeLabel(col.type)})`
                                : 'Selecione um visual para vincular este campo'
                            }
                            className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded text-xs text-left transition-colors ${
                              isBound
                                ? 'bg-amber-50 text-amber-950 font-medium'
                                : selectedVisual
                                ? 'text-neutral-700 hover:bg-neutral-100'
                                : 'text-neutral-500 cursor-default'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`text-[10px] font-mono w-3.5 text-center shrink-0 ${
                                  isNumeric ? 'text-amber-700 font-semibold' : 'text-neutral-400'
                                }`}
                              >
                                {isNumeric ? 'Σ' : col.type === 'date' ? 'D' : 'A'}
                              </span>
                              <span className="truncate">{col.label}</span>
                            </span>
                            {col.calculated && (
                              <Activity className="w-3 h-3 text-teal-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-2.5 border-t border-neutral-100 shrink-0">
            <button
              type="button"
              onClick={() => onCreateVisualOfType('bar')}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-950 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo visual</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsDataOpen(true)}
          title="Abrir painel de dados"
          className="w-9 flex flex-col items-center py-3 gap-3 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
        >
          <PanelRightOpen className="w-4 h-4" />
          <span className="text-[11px] font-medium [writing-mode:vertical-rl] rotate-180">
            Dados
          </span>
        </button>
      )}
      </aside>

      {/* Mobile / Tablet Slide-Over Inspector Drawer (< lg) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Painel de visualizações e dados"
        >
          <div
            className="absolute inset-0 bg-neutral-900/45"
            onClick={onCloseMobile}
          />
          <div className="relative w-full max-w-[360px] h-full bg-white shadow-2xl flex flex-col">
            <div className="px-3 py-2.5 border-b border-neutral-200 flex items-center justify-between gap-2 shrink-0">
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-neutral-100 rounded-md flex-1">
                <button
                  type="button"
                  onClick={() => setMobileTab('viz')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors ${
                    mobileTab === 'viz'
                      ? 'bg-white text-neutral-950 font-semibold shadow-sm'
                      : 'text-neutral-600'
                  }`}
                >
                  Visualizações
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('data')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors ${
                    mobileTab === 'data'
                      ? 'bg-white text-neutral-950 font-semibold shadow-sm'
                      : 'text-neutral-600'
                  }`}
                >
                  Dados
                </button>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Fechar painel"
                className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
              {mobileTab === 'viz' ? (
                <>
                  <div>
                    <div className="text-[11px] font-medium text-neutral-500 mb-2">
                      {selectedVisual ? 'Tipo do visual selecionado' : 'Inserir novo visual'}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {VISUAL_TYPES.map((vt) => {
                        const Icon = vt.icon;
                        const active = selectedVisual?.type === vt.type;
                        return (
                          <button
                            key={vt.type}
                            type="button"
                            onClick={() => {
                              if (selectedVisual) {
                                const patch: Partial<VisualConfig> = { type: vt.type };
                                if (vt.type === 'kpi' && !selectedVisual.yField && numericCols[0]) {
                                  patch.yField = numericCols[0].key;
                                }
                                if (vt.type === 'scatter' && !selectedVisual.y2Field && numericCols[1]) {
                                  patch.y2Field = numericCols[1].key;
                                }
                                if (vt.type === 'table' && !selectedVisual.tableColumns) {
                                  patch.tableColumns = columns.slice(0, 7).map((c) => c.key);
                                }
                                onUpdateVisual(selectedVisual.id, patch);
                              } else {
                                handleCreateVisual(vt.type);
                              }
                            }}
                            className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-md border text-[11px] transition-colors ${
                              active
                                ? 'bg-amber-50 border-amber-600 text-amber-900 font-semibold'
                                : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span className="truncate max-w-full">{vt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedVisual ? (
                    <div className="space-y-3 pt-3 border-t border-neutral-100">
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                          Título
                        </label>
                        <input
                          type="text"
                          value={selectedVisual.title}
                          onChange={(e) => onUpdateVisual(selectedVisual.id, { title: e.target.value })}
                          className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                        />
                      </div>

                      {selectedVisual.type !== 'kpi' && (
                        <div>
                          <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                            {selectedVisual.type === 'slicer'
                              ? 'Campo do filtro'
                              : selectedVisual.type === 'table'
                              ? 'Campo de filtro ao clicar'
                              : 'Eixo X / Categoria'}
                          </label>
                          <select
                            value={selectedVisual.xField ?? ''}
                            onChange={(e) =>
                              onUpdateVisual(selectedVisual.id, { xField: e.target.value || undefined })
                            }
                            className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                          >
                            <option value="">Selecionar campo...</option>
                            {columns.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.label} ({c.tableName})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {selectedVisual.type !== 'slicer' && selectedVisual.type !== 'table' && (
                        <div>
                          <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                            {selectedVisual.type === 'scatter' ? 'Valor Eixo X' : 'Valor / Métrica'}
                          </label>
                          <select
                            value={selectedVisual.yField ?? ''}
                            onChange={(e) => {
                              const col = columns.find((c) => c.key === e.target.value);
                              onUpdateVisual(selectedVisual.id, {
                                yField: e.target.value || undefined,
                                format:
                                  col?.type === 'currency'
                                    ? 'currency'
                                    : col?.type === 'percent'
                                    ? 'percent'
                                    : selectedVisual.format,
                              });
                            }}
                            className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                          >
                            <option value="">Contagem de linhas</option>
                            {columns.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {selectedVisual.type !== 'slicer' && selectedVisual.type !== 'table' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                              Agregação
                            </label>
                            <select
                              value={selectedVisual.aggregation}
                              onChange={(e) =>
                                onUpdateVisual(selectedVisual.id, {
                                  aggregation: e.target.value as AggregationType,
                                })
                              }
                              className="w-full px-2 py-2 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                            >
                              <option value="sum">Soma</option>
                              <option value="avg">Média</option>
                              <option value="count">Contagem</option>
                              <option value="distinct">Distintos</option>
                              <option value="min">Mínimo</option>
                              <option value="max">Máximo</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                              Formato
                            </label>
                            <select
                              value={selectedVisual.format}
                              onChange={(e) =>
                                onUpdateVisual(selectedVisual.id, {
                                  format: e.target.value as NumberFormat,
                                })
                              }
                              className="w-full px-2 py-2 text-xs bg-white border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                            >
                              <option value="currency">Moeda (R$)</option>
                              <option value="number">Número</option>
                              <option value="compact">Compacto</option>
                              <option value="percent">Percentual</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="pt-3 border-t border-neutral-100 text-xs text-neutral-500 leading-relaxed">
                      Toque em um visual no relatório para ajustar seus campos, ou escolha um tipo acima para inserir um novo.
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={fieldSearch}
                      onChange={(e) => setFieldSearch(e.target.value)}
                      placeholder="Pesquisar campos..."
                      className="w-full pl-8 pr-2.5 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
                    />
                  </div>
                  {tables.length === 0 ? (
                    <p className="py-6 text-xs text-neutral-400 text-center">
                      Nenhuma tabela importada ainda.
                    </p>
                  ) : (
                    tables.map((table) => {
                      const filteredCols = table.columns.filter(
                        (c) =>
                          !query ||
                          c.label.toLowerCase().includes(query) ||
                          c.key.toLowerCase().includes(query)
                      );
                      if (query && filteredCols.length === 0) return null;
                      const isExpanded = expandedTables[table.id] !== false;
                      return (
                        <div key={table.id}>
                          <button
                            type="button"
                            onClick={() => toggleTable(table.id)}
                            className="w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded text-left text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                            )}
                            <Table2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            <span className="truncate">{table.name}</span>
                          </button>
                          {isExpanded && (
                            <div className="ml-3 pl-2 border-l border-neutral-100 space-y-0.5 mt-0.5">
                              {filteredCols.map((col) => {
                                const isNumeric =
                                  col.type === 'number' ||
                                  col.type === 'currency' ||
                                  col.type === 'percent';
                                return (
                                  <button
                                    key={`${table.id}_${col.key}`}
                                    type="button"
                                    disabled={!selectedVisual}
                                    onClick={() => handleFieldClick(col)}
                                    className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-xs text-left text-neutral-700 hover:bg-neutral-100 disabled:text-neutral-400"
                                  >
                                    <span
                                      className={`text-[10px] font-mono w-3.5 text-center shrink-0 ${
                                        isNumeric ? 'text-amber-700 font-semibold' : 'text-neutral-400'
                                      }`}
                                    >
                                      {isNumeric ? 'Σ' : col.type === 'date' ? 'D' : 'A'}
                                    </span>
                                    <span className="truncate">{col.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
