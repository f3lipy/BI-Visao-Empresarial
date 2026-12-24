import type {
  AggregationType,
  BIWorkspace,
  ColumnDef,
  ColumnType,
  CrossFilter,
  DataRow,
  DataTable,
  NumberFormat,
  TableRelationship,
} from '../types/bi';

export const CHART_PALETTE = [
  '#D97706', // Amber gold (brand signature)
  '#0F766E', // Deep teal
  '#1D4ED8', // Cobalt blue
  '#4F46E5', // Indigo
  '#BE123C', // Crimson rose
  '#15803D', // Forest green
  '#64748B', // Cool slate
  '#9333EA', // Violet
];

export const MONTH_ORDER: Record<string, number> = {
  Jan: 1,
  Fev: 2,
  Mar: 3,
  Abr: 4,
  Mai: 5,
  Jun: 6,
  Jul: 7,
  Ago: 8,
  Set: 9,
  Out: 10,
  Nov: 11,
  Dez: 12,
};

/**
 * Joins the primary fact table with all actively related dimension tables
 * so visuals can filter and aggregate seamlessly across the star schema.
 */
export function buildJoinedDataset(
  tables: DataTable[],
  relationships: TableRelationship[],
  primaryFactTableId: string
): { rows: DataRow[]; columns: (ColumnDef & { tableId: string; tableName: string; qualifiedKey: string })[] } {
  const factTable = tables.find((t) => t.id === primaryFactTableId) ?? tables[0];
  if (!factTable) {
    return { rows: [], columns: [] };
  }

  // Build quick lookup indexes for active relationships pointing to/from fact table
  const tableMap = new Map<string, DataTable>(tables.map((t) => [t.id, t]));
  const activeRels = relationships.filter(
    (r) => r.active && (r.fromTableId === factTable.id || r.toTableId === factTable.id)
  );

  const dimLookups: {
    factKey: string;
    dimTable: DataTable;
    dimKey: string;
    index: Map<string, DataRow>;
  }[] = [];

  for (const rel of activeRels) {
    const isFromFact = rel.fromTableId === factTable.id;
    const dimTableId = isFromFact ? rel.toTableId : rel.fromTableId;
    const factKey = isFromFact ? rel.fromColumn : rel.toColumn;
    const dimKey = isFromFact ? rel.toColumn : rel.fromColumn;
    const dimTable = tableMap.get(dimTableId);
    if (!dimTable) continue;

    const index = new Map<string, DataRow>();
    for (const row of dimTable.rows) {
      const val = row[dimKey];
      if (val !== null && val !== undefined) {
        index.set(String(val), row);
      }
    }
    dimLookups.push({ factKey, dimTable, dimKey, index });
  }

  // Collect unified column list (avoiding duplicate key collisions)
  const seenKeys = new Set<string>();
  const columns: (ColumnDef & { tableId: string; tableName: string; qualifiedKey: string })[] = [];

  for (const col of factTable.columns) {
    seenKeys.add(col.key);
    columns.push({ ...col, tableId: factTable.id, tableName: factTable.name, qualifiedKey: col.key });
  }

  for (const lookup of dimLookups) {
    for (const col of lookup.dimTable.columns) {
      if (seenKeys.has(col.key)) continue;
      seenKeys.add(col.key);
      columns.push({
        ...col,
        tableId: lookup.dimTable.id,
        tableName: lookup.dimTable.name,
        qualifiedKey: col.key,
      });
    }
  }

  // Merge rows
  const rows: DataRow[] = factTable.rows.map((factRow) => {
    const merged: DataRow = { ...factRow };
    for (const lookup of dimLookups) {
      const joinVal = factRow[lookup.factKey];
      if (joinVal !== null && joinVal !== undefined) {
        const match = lookup.index.get(String(joinVal));
        if (match) {
          for (const key of Object.keys(match)) {
            if (!(key in merged)) {
              merged[key] = match[key];
            }
          }
        }
      }
    }
    return merged;
  });

  return { rows, columns };
}

export function applyCrossFilters(
  rows: DataRow[],
  filters: CrossFilter[],
  excludeVisualId?: string
): DataRow[] {
  const activeFilters = filters.filter(
    (f) => f.values.length > 0 && (!excludeVisualId || f.sourceVisualId !== excludeVisualId)
  );
  if (activeFilters.length === 0) return rows;

  return rows.filter((row) =>
    activeFilters.every((filter) => {
      const val = row[filter.field];
      const strVal = val === null || val === undefined ? '(Vazio)' : String(val);
      return filter.values.includes(strVal);
    })
  );
}

export function aggregateValues(values: (string | number | null | undefined)[], agg: AggregationType): number {
  if (agg === 'count') {
    return values.filter((v) => v !== null && v !== undefined && v !== '').length;
  }
  if (agg === 'distinct') {
    const set = new Set(values.filter((v) => v !== null && v !== undefined && v !== '').map(String));
    return set.size;
  }
  const nums: number[] = [];
  for (const v of values) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      nums.push(v);
    } else if (typeof v === 'string' && v.trim() !== '') {
      const parsed = Number(v);
      if (Number.isFinite(parsed)) nums.push(parsed);
    }
  }
  if (nums.length === 0) return 0;

  switch (agg) {
    case 'sum':
      return nums.reduce((acc, n) => acc + n, 0);
    case 'avg':
      return nums.reduce((acc, n) => acc + n, 0) / nums.length;
    case 'min':
      return Math.min(...nums);
    case 'max':
      return Math.max(...nums);
    default:
      return 0;
  }
}

export function groupAndAggregate(
  rows: DataRow[],
  categoryField: string,
  valueField: string | undefined,
  aggregation: AggregationType,
  sortBy: 'valueDesc' | 'valueAsc' | 'labelAsc' | 'labelDesc' | 'natural' = 'valueDesc',
  topN?: number
): { name: string; value: number; rawValues: DataRow[] }[] {
  const groups = new Map<string, DataRow[]>();
  for (const row of rows) {
    const raw = row[categoryField];
    const key = raw === null || raw === undefined || raw === '' ? '(Vazio)' : String(raw);
    const list = groups.get(key);
    if (list) {
      list.push(row);
    } else {
      groups.set(key, [row]);
    }
  }

  const result = Array.from(groups.entries()).map(([name, groupRows]) => {
    const vals = valueField ? groupRows.map((r) => r[valueField]) : groupRows.map(() => 1);
    const effectiveAgg = valueField ? aggregation : 'count';
    return {
      name,
      value: aggregateValues(vals, effectiveAgg),
      rawValues: groupRows,
    };
  });

  if (sortBy === 'valueDesc') {
    result.sort((a, b) => b.value - a.value);
  } else if (sortBy === 'valueAsc') {
    result.sort((a, b) => a.value - b.value);
  } else if (sortBy === 'labelAsc') {
    result.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } else if (sortBy === 'labelDesc') {
    result.sort((a, b) => b.name.localeCompare(a.name, 'pt-BR'));
  } else if (sortBy === 'natural') {
    const hasMonths = result.every((item) => item.name in MONTH_ORDER);
    if (hasMonths) {
      result.sort((a, b) => (MONTH_ORDER[a.name] ?? 99) - (MONTH_ORDER[b.name] ?? 99));
    } else {
      result.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }
  }

  if (topN && topN > 0 && result.length > topN) {
    return result.slice(0, topN);
  }
  return result;
}

export function formatMetric(value: number, format: NumberFormat = 'auto', compact = false): string {
  if (!Number.isFinite(value)) return '—';

  if (format === 'currency') {
    if (compact && Math.abs(value) >= 1_000_000) {
      return `R$ ${(value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`;
    }
    if (compact && Math.abs(value) >= 10_000) {
      return `R$ ${(value / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    }
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: Math.abs(value) < 1000 ? 2 : 0,
      maximumFractionDigits: Math.abs(value) < 1000 ? 2 : 0,
    });
  }

  if (format === 'percent') {
    const pct = Math.abs(value) <= 1.5 && value !== 0 ? value * 100 : value;
    return `${pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  }

  if (format === 'compact' || compact) {
    if (Math.abs(value) >= 1_000_000) {
      return `${(value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`;
    }
    if (Math.abs(value) >= 10_000) {
      return `${(value / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
    }
  }

  if (Number.isInteger(value)) {
    return value.toLocaleString('pt-BR');
  }
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

export function formatCellValue(value: string | number | null | undefined, type: ColumnType): string {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'currency' && typeof value === 'number') {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  if (type === 'percent' && typeof value === 'number') {
    const pct = Math.abs(value) <= 1.5 && value !== 0 ? value * 100 : value;
    return `${pct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  }
  if (type === 'number' && typeof value === 'number') {
    return Number.isInteger(value)
      ? value.toLocaleString('pt-BR')
      : value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  }
  if (type === 'date' && typeof value === 'string') {
    const parts = value.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }
  return String(value);
}

export function getAggregationLabel(agg: AggregationType): string {
  const labels: Record<AggregationType, string> = {
    sum: 'Soma',
    avg: 'Média',
    count: 'Contagem',
    min: 'Mínimo',
    max: 'Máximo',
    distinct: 'Distintos',
  };
  return labels[agg];
}

export function getColumnTypeLabel(type: ColumnType): string {
  const labels: Record<ColumnType, string> = {
    text: 'Texto',
    number: 'Número',
    currency: 'Moeda',
    percent: 'Percentual',
    date: 'Data',
  };
  return labels[type];
}

/**
 * Smart CSV / TSV parser supporting Brazilian semicolon delimiters,
 * quoted fields, and automatic type detection.
 */
export function parseDelimitedText(
  rawText: string,
  tableName = 'Dados_Importados'
): { table: DataTable; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      table: { id: '', name: tableName, columns: [], rows: [], position: { x: 80, y: 80 } },
      error: 'O texto informado está vazio.',
    };
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      table: { id: '', name: tableName, columns: [], rows: [], position: { x: 80, y: 80 } },
      error: 'Informe ao menos o cabeçalho e uma linha de dados.',
    };
  }

  // Detect delimiter: tab > semicolon > comma
  const headerLine = lines[0];
  const tabCount = (headerLine.match(/\t/g) || []).length;
  const semiCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  const delimiter = tabCount >= semiCount && tabCount >= commaCount && tabCount > 0
    ? '\t'
    : semiCount >= commaCount && semiCount > 0
    ? ';'
    : ',';

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const rawHeaders = splitLine(lines[0]).map((h, i) =>
    h.replace(/^["']|["']$/g, '').trim() || `Coluna_${i + 1}`
  );
  // Deduplicate headers
  const headers: string[] = [];
  const seen = new Map<string, number>();
  for (const h of rawHeaders) {
    const count = seen.get(h) ?? 0;
    headers.push(count === 0 ? h : `${h}_${count + 1}`);
    seen.set(h, count + 1);
  }

  const rawRows = lines.slice(1).map((line) => splitLine(line));

  const tryParseNumber = (s: string): number | null => {
    if (!s) return null;
    const cleaned = s
      .replace(/^R\$\s*/i, '')
      .replace(/%$/, '')
      .trim();
    if (!cleaned) return null;
    // Handle Brazilian number format: 1.234,56
    let normalized = cleaned;
    if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(cleaned)) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else if (/^-?\d+,\d+$/.test(cleaned)) {
      normalized = cleaned.replace(',', '.');
    } else if (/^-?\d{1,3}(,\d{3})*(\.\d+)?$/.test(cleaned)) {
      normalized = cleaned.replace(/,/g, '');
    }
    if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  };

  const columns: ColumnDef[] = headers.map((header, idx) => {
    const sample = rawRows.slice(0, 60).map((r) => r[idx] ?? '').filter((v) => v !== '');
    if (sample.length === 0) {
      return { key: header, label: header, type: 'text' };
    }
    const lowerHeader = header.toLowerCase();
    const looksCurrency =
      sample.some((v) => v.includes('R$')) ||
      /receita|valor|preco|preço|custo|lucro|faturamento|mrr|ticket|salario|salário/.test(lowerHeader);
    const looksPercent =
      sample.some((v) => v.trim().endsWith('%')) ||
      /margem|desconto|taxa|churn|percentual|conversao|conversão/.test(lowerHeader);
    const looksDate = sample.every(
      (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) || /^\d{2}\/\d{2}\/\d{4}$/.test(v)
    );
    if (looksDate) {
      return { key: header, label: header, type: 'date' };
    }
    const numericRatio = sample.filter((v) => tryParseNumber(v) !== null).length / sample.length;
    if (numericRatio >= 0.85) {
      if (looksPercent) return { key: header, label: header, type: 'percent' };
      if (looksCurrency) return { key: header, label: header, type: 'currency' };
      return { key: header, label: header, type: 'number' };
    }
    return { key: header, label: header, type: 'text' };
  });

  const rows: DataRow[] = rawRows.map((cols) => {
    const obj: DataRow = {};
    columns.forEach((col, i) => {
      const raw = cols[i] ?? '';
      if (col.type === 'number' || col.type === 'currency' || col.type === 'percent') {
        obj[col.key] = tryParseNumber(raw);
      } else if (col.type === 'date' && /^\d{2}\/\d{2}\/\d{4}$/.test(raw)) {
        const [d, m, y] = raw.split('/');
        obj[col.key] = `${y}-${m}-${d}`;
      } else {
        obj[col.key] = raw || null;
      }
    });
    return obj;
  });

  return {
    table: {
      id: `tbl_${Date.now()}`,
      name: tableName.trim().replace(/\s+/g, '_') || 'Dados_Importados',
      description: `Tabela importada com ${rows.length} registros`,
      columns,
      rows,
      position: { x: 80, y: 80 },
      isFact: true,
    },
  };
}

export function parseJsonToTable(
  jsonText: string,
  tableName = 'Dados_JSON'
): { table: DataTable; error?: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).data)
      ? ((parsed as Record<string, unknown>).data as unknown[])
      : null;

    if (!arr || arr.length === 0 || typeof arr[0] !== 'object' || arr[0] === null) {
      return {
        table: { id: '', name: tableName, columns: [], rows: [], position: { x: 80, y: 80 } },
        error: 'O JSON deve conter um array de objetos válido.',
      };
    }

    const keys = Array.from(
      new Set(
        arr.slice(0, 100).flatMap((item) =>
          item && typeof item === 'object' ? Object.keys(item as Record<string, unknown>) : []
        )
      )
    );

    const columns: ColumnDef[] = keys.map((key) => {
      const vals = arr
        .slice(0, 60)
        .map((item) => (item as Record<string, unknown>)[key])
        .filter((v) => v !== null && v !== undefined && v !== '');
      const allNumbers = vals.length > 0 && vals.every((v) => typeof v === 'number' && Number.isFinite(v));
      const lower = key.toLowerCase();
      if (allNumbers) {
        if (/receita|valor|preco|preço|custo|lucro|mrr|ticket/.test(lower)) {
          return { key, label: key, type: 'currency' };
        }
        if (/margem|taxa|churn|desconto/.test(lower)) {
          return { key, label: key, type: 'percent' };
        }
        return { key, label: key, type: 'number' };
      }
      return { key, label: key, type: 'text' };
    });

    const rows: DataRow[] = arr.map((item) => {
      const src = (item ?? {}) as Record<string, unknown>;
      const row: DataRow = {};
      for (const col of columns) {
        const val = src[col.key];
        if (typeof val === 'number' || typeof val === 'string') {
          row[col.key] = val;
        } else if (val === null || val === undefined) {
          row[col.key] = null;
        } else {
          row[col.key] = String(val);
        }
      }
      return row;
    });

    return {
      table: {
        id: `tbl_${Date.now()}`,
        name: tableName.trim().replace(/\s+/g, '_') || 'Dados_JSON',
        description: `Tabela JSON com ${rows.length} registros`,
        columns,
        rows,
        position: { x: 80, y: 80 },
        isFact: true,
      },
    };
  } catch {
    return {
      table: { id: '', name: tableName, columns: [], rows: [], position: { x: 80, y: 80 } },
      error: 'Não foi possível interpretar o arquivo JSON.',
    };
  }
}

/**
 * Safe recursive-descent arithmetic expression evaluator for calculated columns.
 * Supports: [Nome_Coluna], numeric literals, +, -, *, /, parentheses.
 * Never uses eval or new Function.
 */
export function evaluateFormulaOnRow(formula: string, row: DataRow): number | null {
  try {
    // Substitute [Column] tokens with numeric values
    const replaced = formula.replace(/\[([^\]]+)\]/g, (_, colName: string) => {
      const raw = row[colName.trim()];
      const num = typeof raw === 'number' ? raw : Number(raw);
      return Number.isFinite(num) ? String(num) : '0';
    });

    const tokens = replaced.match(/\d+(\.\d+)?|[+\-*/()]/g);
    if (!tokens || tokens.length === 0) return null;

    let pos = 0;

    const parseExpr = (): number => {
      let left = parseTerm();
      while (tokens[pos] === '+' || tokens[pos] === '-') {
        const op = tokens[pos++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parseFactor();
      while (tokens[pos] === '*' || tokens[pos] === '/') {
        const op = tokens[pos++];
        const right = parseFactor();
        left = op === '*' ? left * right : right === 0 ? 0 : left / right;
      }
      return left;
    };

    const parseFactor = (): number => {
      if (tokens[pos] === '(') {
        pos++;
        const val = parseExpr();
        if (tokens[pos] === ')') pos++;
        return val;
      }
      if (tokens[pos] === '-') {
        pos++;
        return -parseFactor();
      }
      if (tokens[pos] === '+') {
        pos++;
        return parseFactor();
      }
      const num = Number(tokens[pos++]);
      if (!Number.isFinite(num)) throw new Error('Token inválido');
      return num;
    };

    const result = parseExpr();
    return Number.isFinite(result) ? Number(result.toFixed(4)) : null;
  } catch {
    return null;
  }
}

export function exportRowsToCSV(rows: DataRow[], columns: ColumnDef[], filename = 'bi_visao_empresarial_export.csv') {
  const escape = (v: unknown) => {
    const str = v === null || v === undefined ? '' : String(v);
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = columns.map((c) => escape(c.label)).join(';');
  const body = rows.map((r) => columns.map((c) => escape(r[c.key])).join(';')).join('\n');
  const csv = `\uFEFF${header}\n${body}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportWorkspaceToJSON(workspace: BIWorkspace) {
  const json = JSON.stringify(workspace, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${workspace.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
