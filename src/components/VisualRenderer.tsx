import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts';
import { ArrowUpDown, Check, Search } from 'lucide-react';
import type { ColumnDef, CrossFilter, DataRow, VisualConfig } from '../types/bi';
import {
  aggregateValues,
  applyCrossFilters,
  CHART_PALETTE,
  formatCellValue,
  formatMetric,
  getAggregationLabel,
  groupAndAggregate,
} from '../utils/dataEngine';

interface VisualRendererProps {
  visual: VisualConfig;
  rows: DataRow[];
  columns: (ColumnDef & { tableId: string; tableName: string; qualifiedKey: string })[];
  crossFilters: CrossFilter[];
  onToggleFilter: (field: string, label: string, value: string, sourceVisualId: string) => void;
  onClearFieldFilter: (field: string) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    payload?: Record<string, unknown>;
    color?: string;
  }>;
  label?: string;
  format: VisualConfig['format'];
  metricLabel?: string;
  y2Label?: string;
  y2Format?: VisualConfig['format'];
}

function ChartTooltip({
  active,
  payload,
  label,
  format,
  metricLabel,
  y2Label,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0];
  return (
    <div className="bg-white border border-neutral-200 rounded-md shadow-md px-3 py-2 text-xs">
      {label && <div className="font-semibold text-neutral-900 mb-1">{label}</div>}
      {payload.length === 1 && point.payload && 'x' in point.payload && 'y' in point.payload ? (
        <div className="space-y-1">
          <div className="font-semibold text-neutral-900 mb-1">
            {String(point.payload.name ?? '')}
          </div>
          <div className="flex items-center justify-between gap-4 text-neutral-600">
            <span>{metricLabel ?? 'Eixo X'}</span>
            <span className="font-mono font-medium text-neutral-900 tabular-nums">
              {formatMetric(Number(point.payload.x ?? 0), format)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-neutral-600">
            <span>{y2Label ?? 'Eixo Y'}</span>
            <span className="font-mono font-medium text-neutral-900 tabular-nums">
              {formatMetric(Number(point.payload.y ?? 0), format)}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 text-neutral-600">
          <span>{metricLabel ?? point.name ?? 'Valor'}</span>
          <span className="font-mono font-semibold text-neutral-900 tabular-nums">
            {formatMetric(Number(point.value ?? 0), format)}
          </span>
        </div>
      )}
    </div>
  );
}

export const VisualRenderer: React.FC<VisualRendererProps> = ({
  visual,
  rows,
  columns,
  crossFilters,
  onToggleFilter,
  onClearFieldFilter,
}) => {
  const [tableSort, setTableSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [slicerSearch, setSlicerSearch] = useState('');

  // Exclude self filter so the visual keeps showing its sibling categories for multi-select/toggle
  const filteredRows = useMemo(
    () => applyCrossFilters(rows, crossFilters, visual.id),
    [rows, crossFilters, visual.id]
  );

  // Full filtered rows (used by KPIs so KPIs react to every filter)
  const fullyFilteredRows = useMemo(
    () => applyCrossFilters(rows, crossFilters),
    [rows, crossFilters]
  );

  const colMap = useMemo(
    () => new Map(columns.map((c) => [c.key, c])),
    [columns]
  );

  const xCol = visual.xField ? colMap.get(visual.xField) : undefined;
  const yCol = visual.yField ? colMap.get(visual.yField) : undefined;
  const y2Col = visual.y2Field ? colMap.get(visual.y2Field) : undefined;

  const activeFieldFilter = useMemo(
    () => (visual.xField ? crossFilters.find((f) => f.field === visual.xField) : undefined),
    [crossFilters, visual.xField]
  );

  const isValueSelected = (val: string) =>
    Boolean(activeFieldFilter && activeFieldFilter.values.includes(val));

  const hasSelfFilter = Boolean(activeFieldFilter && activeFieldFilter.values.length > 0);

  // KPI Card
  if (visual.type === 'kpi') {
    const kpiValue = visual.yField
      ? aggregateValues(
          fullyFilteredRows.map((r) => r[visual.yField!]),
          visual.aggregation
        )
      : fullyFilteredRows.length;

    const totalBaseline = visual.yField
      ? aggregateValues(
          rows.map((r) => r[visual.yField!]),
          visual.aggregation
        )
      : rows.length;

    const isFiltered = fullyFilteredRows.length !== rows.length;
    const shareOfTotal =
      totalBaseline > 0 && visual.aggregation !== 'avg' && visual.aggregation !== 'min' && visual.aggregation !== 'max'
        ? (kpiValue / totalBaseline) * 100
        : null;

    return (
      <div className="flex flex-col justify-between h-full pt-1">
        <div>
          <div className="font-display font-bold text-[28px] leading-tight tracking-tight text-neutral-900 font-mono tabular-nums truncate">
            {formatMetric(kpiValue, visual.format, visual.format === 'compact')}
          </div>
          <div className="mt-1.5 text-xs text-neutral-500 flex items-center gap-1.5 flex-wrap">
            <span>{getAggregationLabel(visual.aggregation)}</span>
            {yCol && (
              <>
                <span aria-hidden="true">·</span>
                <span>{yCol.label}</span>
              </>
            )}
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs">
          <span className="text-neutral-500 truncate">
            {visual.compareLabel || `${fullyFilteredRows.length.toLocaleString('pt-BR')} registros`}
          </span>
          {isFiltered && shareOfTotal !== null && (
            <span className="font-mono text-amber-800 font-medium tabular-nums shrink-0 ml-2">
              {shareOfTotal.toFixed(1).replace('.', ',')}% do total
            </span>
          )}
        </div>
      </div>
    );
  }

  // Slicer (Segmentação de Dados)
  if (visual.type === 'slicer') {
    if (!visual.xField) {
      return (
        <div className="h-full flex items-center justify-center text-xs text-neutral-400">
          Selecione um campo no painel Visualizações
        </div>
      );
    }

    const optionRows = groupAndAggregate(
      rows,
      visual.xField,
      undefined,
      'count',
      'valueDesc'
    );
    const filteredOptions = slicerSearch.trim()
      ? optionRows.filter((o) => o.name.toLowerCase().includes(slicerSearch.trim().toLowerCase()))
      : optionRows;

    return (
      <div className="flex flex-col h-full min-h-0">
        {optionRows.length > 5 && (
          <div className="relative mb-2 shrink-0">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={slicerSearch}
              onChange={(e) => setSlicerSearch(e.target.value)}
              placeholder="Buscar opção..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:border-amber-600"
            />
          </div>
        )}
        <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
          {filteredOptions.map((opt) => {
            const checked = isValueSelected(opt.name);
            return (
              <button
                key={opt.name}
                type="button"
                onClick={() =>
                  onToggleFilter(visual.xField!, xCol?.label ?? visual.xField!, opt.name, visual.id)
                }
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-left text-xs transition-colors ${
                  checked
                    ? 'bg-amber-50 text-amber-950 font-medium'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'border-neutral-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span className="truncate">{opt.name}</span>
                </span>
                <span className="font-mono text-[11px] text-neutral-400 tabular-nums shrink-0">
                  {opt.value.toLocaleString('pt-BR')}
                </span>
              </button>
            );
          })}
          {filteredOptions.length === 0 && (
            <div className="py-4 text-center text-xs text-neutral-400">Nenhuma opção encontrada</div>
          )}
        </div>
        {hasSelfFilter && (
          <button
            type="button"
            onClick={() => onClearFieldFilter(visual.xField!)}
            className="mt-2 pt-1.5 border-t border-neutral-100 text-[11px] text-amber-700 hover:text-amber-900 font-medium text-left shrink-0"
          >
            Limpar seleção ({activeFieldFilter?.values.length})
          </button>
        )}
      </div>
    );
  }

  // Table Visual
  if (visual.type === 'table') {
    const selectedCols = (visual.tableColumns && visual.tableColumns.length > 0
      ? visual.tableColumns
      : columns.slice(0, 7).map((c) => c.key)
    )
      .map((key) => colMap.get(key))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    const displayRows = [...fullyFilteredRows];
    if (tableSort) {
      displayRows.sort((a, b) => {
        const av = a[tableSort.key];
        const bv = b[tableSort.key];
        if (typeof av === 'number' && typeof bv === 'number') {
          return tableSort.dir === 'asc' ? av - bv : bv - av;
        }
        return tableSort.dir === 'asc'
          ? String(av ?? '').localeCompare(String(bv ?? ''), 'pt-BR')
          : String(bv ?? '').localeCompare(String(av ?? ''), 'pt-BR');
      });
    }

    const previewRows = displayRows.slice(0, 60);

    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex-1 overflow-auto border border-neutral-200 rounded">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-neutral-50 sticky top-0 z-10">
              <tr className="border-b border-neutral-200">
                {selectedCols.map((col) => {
                  const isNumeric =
                    col.type === 'number' || col.type === 'currency' || col.type === 'percent';
                  return (
                    <th
                      key={col.key}
                      className={`px-3 py-2 font-semibold text-neutral-700 whitespace-nowrap ${
                        isNumeric ? 'text-right' : 'text-left'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setTableSort((prev) =>
                            prev && prev.key === col.key
                              ? { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
                              : { key: col.key, dir: isNumeric ? 'desc' : 'asc' }
                          )
                        }
                        className="inline-flex items-center gap-1 hover:text-neutral-950"
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown className="w-3 h-3 text-neutral-400" />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {previewRows.map((row, idx) => {
                const filterField = visual.xField ?? selectedCols[0]?.key;
                const rowKeyVal = filterField ? String(row[filterField] ?? '') : '';
                const active = filterField ? isValueSelected(rowKeyVal) : false;
                return (
                  <tr
                    key={idx}
                    onClick={() => {
                      if (filterField && rowKeyVal) {
                        onToggleFilter(
                          filterField,
                          colMap.get(filterField)?.label ?? filterField,
                          rowKeyVal,
                          visual.id
                        );
                      }
                    }}
                    className={`cursor-pointer transition-colors ${
                      active ? 'bg-amber-50' : 'hover:bg-neutral-50'
                    }`}
                  >
                    {selectedCols.map((col) => {
                      const isNumeric =
                        col.type === 'number' || col.type === 'currency' || col.type === 'percent';
                      return (
                        <td
                          key={col.key}
                          className={`px-3 py-2 whitespace-nowrap ${
                            isNumeric
                              ? 'text-right font-mono tabular-nums text-neutral-800'
                              : 'text-left text-neutral-700'
                          }`}
                        >
                          {formatCellValue(row[col.key], col.type)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {previewRows.length === 0 && (
            <div className="py-8 text-center text-xs text-neutral-400">
              Nenhum registro corresponde aos filtros ativos.
            </div>
          )}
        </div>
        <div className="pt-2 text-[11px] text-neutral-500 flex items-center justify-between shrink-0">
          <span>
            Exibindo {previewRows.length.toLocaleString('pt-BR')} de{' '}
            {displayRows.length.toLocaleString('pt-BR')} registros
          </span>
          {visual.xField && <span>Clique em uma linha para filtrar por {xCol?.label ?? visual.xField}</span>}
        </div>
      </div>
    );
  }

  // Scatter Visual
  if (visual.type === 'scatter') {
    if (!visual.xField || !visual.yField || !visual.y2Field) {
      return (
        <div className="h-full flex items-center justify-center text-xs text-neutral-400 text-center px-4">
          Configure Categoria, Valor (Eixo X) e Valor Secundário (Eixo Y) no painel lateral.
        </div>
      );
    }

    const groupedX = groupAndAggregate(
      filteredRows,
      visual.xField,
      visual.yField,
      visual.aggregation,
      'natural'
    );
    const groupedY = new Map(
      groupAndAggregate(
        filteredRows,
        visual.xField,
        visual.y2Field,
        visual.y2Aggregation ?? visual.aggregation,
        'natural'
      ).map((g) => [g.name, g.value])
    );

    const scatterData = groupedX.map((g) => ({
      name: g.name,
      x: g.value,
      y: groupedY.get(g.name) ?? 0,
    }));

    return (
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 12, right: 16, bottom: 8, left: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis
            type="number"
            dataKey="x"
            name={yCol?.label ?? visual.yField}
            tickFormatter={(v) => formatMetric(Number(v), visual.format, true)}
            tick={{ fontSize: 11, fill: '#6B7280', fontFamily: 'JetBrains Mono' }}
            axisLine={{ stroke: '#E5E7EB' }}
            tickLine={false}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={y2Col?.label ?? visual.y2Field}
            tickFormatter={(v) => formatMetric(Number(v), visual.format, true)}
            tick={{ fontSize: 11, fill: '#6B7280', fontFamily: 'JetBrains Mono' }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip
            cursor={{ strokeDasharray: '3 3', stroke: '#9CA3AF' }}
            content={
              <ChartTooltip
                format={visual.format}
                metricLabel={yCol?.label ?? visual.yField}
                y2Label={y2Col?.label ?? visual.y2Field}
              />
            }
          />
          <Scatter
            data={scatterData}
            fill={visual.color}
            className="cursor-pointer"
            onClick={(pt) => {
              const payload = (pt as unknown as { payload?: { name?: string }; name?: string });
              const pointName = payload?.payload?.name ?? payload?.name;
              if (pointName && visual.xField) {
                onToggleFilter(visual.xField, xCol?.label ?? visual.xField, pointName, visual.id);
              }
            }}
          >
            {scatterData.map((entry, idx) => (
              <Cell
                key={idx}
                fill={visual.color}
                fillOpacity={hasSelfFilter ? (isValueSelected(entry.name) ? 1 : 0.25) : 0.85}
                stroke={isValueSelected(entry.name) ? '#111827' : 'none'}
                strokeWidth={isValueSelected(entry.name) ? 1.5 : 0}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  // Standard Categorical Charts: bar, horizontalBar, line, area, donut
  if (!visual.xField) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-neutral-400">
        Selecione um campo de Eixo / Categoria no painel lateral.
      </div>
    );
  }

  const chartData = groupAndAggregate(
    filteredRows,
    visual.xField,
    visual.yField,
    visual.aggregation,
    visual.sortBy ?? 'valueDesc',
    visual.topN
  );

  if (chartData.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-neutral-400">
        Sem dados para os filtros selecionados.
      </div>
    );
  }

  const metricLabel = yCol
    ? `${getAggregationLabel(visual.aggregation)} de ${yCol.label}`
    : 'Contagem de registros';

  const handleCategoryClick = (name?: string) => {
    if (!name || !visual.xField) return;
    onToggleFilter(visual.xField, xCol?.label ?? visual.xField, name, visual.id);
  };

  if (visual.type === 'bar') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: visual.showLabels ? 20 : 8, right: 12, bottom: 4, left: 4 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#ECEEF1" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#4B5563' }}
            axisLine={{ stroke: '#E5E7EB' }}
            tickLine={false}
            interval={0}
            tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 12)}…` : v)}
          />
          <YAxis
            tickFormatter={(v) => formatMetric(Number(v), visual.format, true)}
            tick={{ fontSize: 11, fill: '#6B7280', fontFamily: 'JetBrains Mono' }}
            axisLine={false}
            tickLine={false}
            width={66}
          />
          <Tooltip
            cursor={{ fill: 'rgba(17, 24, 39, 0.04)' }}
            content={<ChartTooltip format={visual.format} metricLabel={metricLabel} />}
          />
          <Bar
            dataKey="value"
            radius={[4, 4, 0, 0]}
            className="cursor-pointer"
            maxBarSize={54}
            onClick={(entry) => handleCategoryClick(entry?.name)}
          >
            {chartData.map((entry, idx) => (
              <Cell
                key={idx}
                fill={visual.color}
                fillOpacity={hasSelfFilter ? (isValueSelected(entry.name) ? 1 : 0.28) : 0.92}
              />
            ))}
            {visual.showLabels && (
              <LabelList
                dataKey="value"
                position="top"
                formatter={(v: unknown) => formatMetric(Number(v), visual.format, true)}
                style={{ fontSize: 10, fill: '#4B5563', fontFamily: 'JetBrains Mono' }}
              />
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (visual.type === 'horizontalBar') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: visual.showLabels ? 62 : 16, bottom: 4, left: 6 }}
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#ECEEF1" />
          <XAxis
            type="number"
            tickFormatter={(v) => formatMetric(Number(v), visual.format, true)}
            tick={{ fontSize: 11, fill: '#6B7280', fontFamily: 'JetBrains Mono' }}
            axisLine={{ stroke: '#E5E7EB' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={126}
            tick={{ fontSize: 11, fill: '#374151' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: string) => (v.length > 20 ? `${v.slice(0, 18)}…` : v)}
          />
          <Tooltip
            cursor={{ fill: 'rgba(17, 24, 39, 0.04)' }}
            content={<ChartTooltip format={visual.format} metricLabel={metricLabel} />}
          />
          <Bar
            dataKey="value"
            radius={[0, 4, 4, 0]}
            className="cursor-pointer"
            barSize={20}
            onClick={(entry) => handleCategoryClick(entry?.name)}
          >
            {chartData.map((entry, idx) => (
              <Cell
                key={idx}
                fill={visual.color}
                fillOpacity={hasSelfFilter ? (isValueSelected(entry.name) ? 1 : 0.28) : 0.92}
              />
            ))}
            {visual.showLabels && (
              <LabelList
                dataKey="value"
                position="right"
                formatter={(v: unknown) => formatMetric(Number(v), visual.format, true)}
                style={{ fontSize: 10, fill: '#4B5563', fontFamily: 'JetBrains Mono' }}
              />
            )}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    );
  }

  if (visual.type === 'line') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 12, right: 16, bottom: 4, left: 6 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#ECEEF1" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#4B5563' }}
            axisLine={{ stroke: '#E5E7EB' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatMetric(Number(v), visual.format, true)}
            tick={{ fontSize: 11, fill: '#6B7280', fontFamily: 'JetBrains Mono' }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip content={<ChartTooltip format={visual.format} metricLabel={metricLabel} />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={visual.color}
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: visual.color, strokeWidth: 0 }}
            activeDot={{
              r: 6,
              fill: visual.color,
              stroke: '#FFFFFF',
              strokeWidth: 2,
              className: 'cursor-pointer',
              onClick: (_e: unknown, payload: unknown) => {
                const p = payload as { payload?: { name?: string } };
                handleCategoryClick(p?.payload?.name);
              },
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (visual.type === 'area') {
    const gradientId = `grad_${visual.id}`;
    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 12, right: 16, bottom: 4, left: 6 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={visual.color} stopOpacity={0.22} />
              <stop offset="95%" stopColor={visual.color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#ECEEF1" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#4B5563' }}
            axisLine={{ stroke: '#E5E7EB' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatMetric(Number(v), visual.format, true)}
            tick={{ fontSize: 11, fill: '#6B7280', fontFamily: 'JetBrains Mono' }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip content={<ChartTooltip format={visual.format} metricLabel={metricLabel} />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={visual.color}
            strokeWidth={2.25}
            fill={`url(#${gradientId})`}
            dot={{ r: 3, fill: visual.color, strokeWidth: 0 }}
            activeDot={{
              r: 6,
              fill: visual.color,
              stroke: '#FFFFFF',
              strokeWidth: 2,
              className: 'cursor-pointer',
              onClick: (_e: unknown, payload: unknown) => {
                const p = payload as { payload?: { name?: string } };
                handleCategoryClick(p?.payload?.name);
              },
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  // Donut Chart with interactive legend list
  const totalDonut = chartData.reduce((acc, item) => acc + item.value, 0);
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 min-h-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="54%"
              outerRadius="82%"
              paddingAngle={1.5}
              className="cursor-pointer focus:outline-none"
              onClick={(entry) => handleCategoryClick(entry?.name)}
            >
              {chartData.map((entry, idx) => (
                <Cell
                  key={idx}
                  fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                  fillOpacity={hasSelfFilter ? (isValueSelected(entry.name) ? 1 : 0.28) : 0.95}
                  stroke={isValueSelected(entry.name) ? '#111827' : '#FFFFFF'}
                  strokeWidth={isValueSelected(entry.name) ? 2 : 1}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip format={visual.format} metricLabel={metricLabel} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 shrink-0 max-h-[68px] overflow-y-auto">
        {chartData.slice(0, 8).map((entry, idx) => {
          const pct = totalDonut > 0 ? (entry.value / totalDonut) * 100 : 0;
          const active = isValueSelected(entry.name);
          return (
            <button
              key={entry.name}
              type="button"
              onClick={() => handleCategoryClick(entry.name)}
              className={`flex items-center justify-between gap-1.5 text-[11px] rounded px-1.5 py-0.5 transition-colors text-left ${
                active ? 'bg-amber-50 text-amber-950 font-semibold' : 'text-neutral-600 hover:bg-neutral-50'
              } ${hasSelfFilter && !active ? 'opacity-45' : ''}`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                />
                <span className="truncate">{entry.name}</span>
              </span>
              <span className="font-mono tabular-nums text-neutral-500 shrink-0">
                {pct.toFixed(0)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
