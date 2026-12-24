export type ColumnType = 'text' | 'number' | 'currency' | 'percent' | 'date';

export interface ColumnDef {
  key: string;
  label: string;
  type: ColumnType;
  calculated?: boolean;
  formula?: string;
}

export type DataRow = Record<string, string | number | null>;

export interface DataTable {
  id: string;
  name: string;
  description?: string;
  columns: ColumnDef[];
  rows: DataRow[];
  position: { x: number; y: number };
  isFact?: boolean;
}

export interface TableRelationship {
  id: string;
  fromTableId: string;
  fromColumn: string;
  toTableId: string;
  toColumn: string;
  cardinality: '1:*' | '*:1' | '1:1';
  crossFilterDirection: 'single' | 'both';
  active: boolean;
}

export type VisualType =
  | 'kpi'
  | 'bar'
  | 'horizontalBar'
  | 'line'
  | 'area'
  | 'donut'
  | 'scatter'
  | 'table'
  | 'slicer';

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max' | 'distinct';

export type NumberFormat = 'auto' | 'currency' | 'number' | 'compact' | 'percent';

export type VisualColSpan = 3 | 4 | 6 | 8 | 12;

export type VisualHeight = 'sm' | 'md' | 'lg';

export interface VisualConfig {
  id: string;
  title: string;
  subtitle?: string;
  type: VisualType;
  colSpan: VisualColSpan;
  height: VisualHeight;
  xField?: string;       // Category / Axis / Slicer field
  yField?: string;       // Primary numeric metric
  y2Field?: string;      // Secondary numeric metric (scatter Y or comparison)
  aggregation: AggregationType;
  y2Aggregation?: AggregationType;
  format: NumberFormat;
  color: string;
  showLabels?: boolean;
  sortBy?: 'valueDesc' | 'valueAsc' | 'labelAsc' | 'labelDesc' | 'natural';
  topN?: number;
  compareLabel?: string; // KPI comparison descriptor
  // Table visual specific columns
  tableColumns?: string[];
}

export interface ReportPage {
  id: string;
  name: string;
  visuals: VisualConfig[];
}

export interface CrossFilter {
  field: string;
  label: string;
  values: string[];
  sourceVisualId?: string;
}

export type WorkspaceView = 'report' | 'data' | 'model';

export interface BIWorkspace {
  id: string;
  name: string;
  description: string;
  primaryFactTableId: string;
  tables: DataTable[];
  relationships: TableRelationship[];
  pages: ReportPage[];
  updatedAt: string;
}
