import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Filter,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ColumnDef,
  CrossFilter,
  DataRow,
  ReportPage,
  VisualColSpan,
  VisualConfig,
} from '../types/bi';
import { VisualRenderer } from './VisualRenderer';

interface ReportCanvasProps {
  pages: ReportPage[];
  activePageId: string;
  selectedVisualId: string | null;
  rows: DataRow[];
  columns: (ColumnDef & { tableId: string; tableName: string; qualifiedKey: string })[];
  crossFilters: CrossFilter[];
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onRenamePage: (pageId: string, newName: string) => void;
  onDeletePage: (pageId: string) => void;
  onSelectVisual: (visualId: string | null) => void;
  onMoveVisual: (visualId: string, direction: -1 | 1) => void;
  onDuplicateVisual: (visualId: string) => void;
  onDeleteVisual: (visualId: string) => void;
  onToggleFilter: (field: string, label: string, value: string, sourceVisualId: string) => void;
  onClearFieldFilter: (field: string) => void;
  onClearAllFilters: () => void;
  onAddVisual: () => void;
  onOpenImport?: () => void;
  canEdit?: boolean;
}

const COL_SPAN_CLASS: Record<VisualColSpan, string> = {
  3: 'col-span-12 sm:col-span-6 xl:col-span-3',
  4: 'col-span-12 md:col-span-6 xl:col-span-4',
  6: 'col-span-12 lg:col-span-6',
  8: 'col-span-12 lg:col-span-8',
  12: 'col-span-12',
};

const HEIGHT_CLASS: Record<VisualConfig['height'], string> = {
  sm: 'min-h-[154px]',
  md: 'h-[310px]',
  lg: 'h-[390px]',
};

export const ReportCanvas: React.FC<ReportCanvasProps> = ({
  pages,
  activePageId,
  selectedVisualId,
  rows,
  columns,
  crossFilters,
  onSelectPage,
  onAddPage,
  onRenamePage,
  onDeletePage,
  onSelectVisual,
  onMoveVisual,
  onDuplicateVisual,
  onDeleteVisual,
  onToggleFilter,
  onClearFieldFilter,
  onClearAllFilters,
  onAddVisual,
  onOpenImport,
  canEdit = true,
}) => {
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [draftPageName, setDraftPageName] = useState('');

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];
  const activeFilters = crossFilters.filter((f) => f.values.length > 0);

  const commitRename = (pageId: string) => {
    const trimmed = draftPageName.trim();
    if (trimmed) onRenamePage(pageId, trimmed);
    setEditingPageId(null);
  };

  return (
    <div className="flex flex-col flex-1 min-w-0 lg:min-h-0 bg-[#F3F4F6]">
      {/* Active Cross-Filter Strip (shown only when filters are active) */}
      {activeFilters.length > 0 && (
        <div className="px-5 py-2 bg-white border-b border-neutral-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 shrink-0">
              <Filter className="w-3.5 h-3.5 text-amber-600" />
              Filtros ativos:
            </span>
            {activeFilters.map((f) => (
              <button
                key={f.field}
                type="button"
                onClick={() => onClearFieldFilter(f.field)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-amber-50 border border-amber-200 text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap"
                title="Clique para remover este filtro"
              >
                <span className="font-semibold">{f.label}:</span>
                <span className="truncate max-w-[200px]">
                  {f.values.slice(0, 2).join(', ')}
                  {f.values.length > 2 ? ` +${f.values.length - 2}` : ''}
                </span>
                <X className="w-3 h-3 text-amber-700" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClearAllFilters}
            className="text-xs font-medium text-neutral-600 hover:text-neutral-950 whitespace-nowrap shrink-0 underline underline-offset-2"
          >
            Limpar todos
          </button>
        </div>
      )}

      {/* Main Scrollable Report Grid */}
      <div
        className="flex-1 lg:overflow-y-auto p-3 sm:p-5"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onSelectVisual(null);
          }
        }}
      >
        {activePage && activePage.visuals.length > 0 ? (
          <div className="grid grid-cols-12 gap-4 max-w-[1600px] mx-auto">
            {activePage.visuals.map((visual, index) => {
              const isSelected = selectedVisualId === visual.id;
              const isKpiOrSlicer = visual.type === 'kpi' || visual.type === 'slicer';
              const heightClass =
                visual.type === 'kpi'
                  ? 'h-[144px]'
                  : visual.type === 'slicer'
                  ? 'h-[210px]'
                  : HEIGHT_CLASS[visual.height];

              return (
                <section
                  key={visual.id}
                  onClick={(e) => {
                    if (!canEdit) return;
                    e.stopPropagation();
                    onSelectVisual(visual.id);
                  }}
                  className={`${COL_SPAN_CLASS[visual.colSpan]} ${heightClass} group bg-white rounded-md border flex flex-col p-4 transition-[border-color,box-shadow] duration-150 ${
                    canEdit && isSelected
                      ? 'border-amber-600 ring-1 ring-amber-600/30 shadow-sm'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  {/* Visual Card Header */}
                  <div className="flex items-start justify-between gap-2 mb-2 shrink-0 min-h-[22px]">
                    <div className="min-w-0">
                      <h3
                        className={`font-display font-semibold text-neutral-900 truncate ${
                          isKpiOrSlicer ? 'text-[13px]' : 'text-[14px]'
                        }`}
                      >
                        {visual.title}
                      </h3>
                      {visual.subtitle && (
                        <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                          {visual.subtitle}
                        </p>
                      )}
                    </div>

                    {/* Visual Action Affordances (hidden in read-only mode) */}
                    {canEdit && (
                      <div
                        className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveVisual(visual.id, -1);
                          }}
                          title="Mover para antes"
                          className="p-1 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === activePage.visuals.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            onMoveVisual(visual.id, 1);
                          }}
                          title="Mover para depois"
                          className="p-1 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateVisual(visual.id);
                          }}
                          title="Duplicar visual"
                          className="p-1 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteVisual(visual.id);
                          }}
                          title="Remover visual"
                          className="p-1 rounded text-neutral-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Chart / Metric Body */}
                  <div className="flex-1 min-h-0">
                    <VisualRenderer
                      visual={visual}
                      rows={rows}
                      columns={columns}
                      crossFilters={crossFilters}
                      onToggleFilter={onToggleFilter}
                      onClearFieldFilter={onClearFieldFilter}
                    />
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="min-h-[360px] lg:h-full flex flex-col items-center justify-center text-center px-4 sm:px-6 py-10">
            {columns.length === 0 ? (
              <>
                <h2 className="font-display text-lg font-semibold text-neutral-900">
                  Espaço de trabalho em branco
                </h2>
                <p className="text-sm text-neutral-500 mt-1 max-w-md">
                  Importe um arquivo CSV, TSV, JSON ou cole dados de uma planilha para começar a montar seus relatórios.
                </p>
                {canEdit && (
                  <div className="mt-5 flex items-center gap-2.5 flex-wrap justify-center">
                    {onOpenImport && (
                      <button
                        type="button"
                        onClick={onOpenImport}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        Obter dados
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onAddVisual}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Novo visual
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="font-display text-lg font-semibold text-neutral-900">
                  Página sem visuais
                </h2>
                <p className="text-sm text-neutral-500 mt-1 max-w-md">
                  {canEdit
                    ? 'Adicione um gráfico, cartão de indicador, tabela ou segmentação de dados para montar este relatório.'
                    : 'Nenhum visual foi configurado nesta página.'}
                </p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={onAddVisual}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar primeiro visual
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom Report Page Tabs Bar (classic Power BI Desktop pattern) */}
      <div className="h-10 bg-white border-t border-neutral-200 px-3 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center h-full overflow-x-auto min-w-0">
          {pages.map((page) => {
            const isActive = page.id === activePage?.id;
            const isEditing = editingPageId === page.id;

            return (
              <div
                key={page.id}
                className={`relative group flex items-center h-full px-3.5 border-r border-neutral-100 shrink-0 transition-colors ${
                  isActive
                    ? 'bg-neutral-50 text-neutral-950 font-semibold'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                }`}
              >
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-amber-600" />
                )}
                {isEditing ? (
                  <input
                    autoFocus
                    type="text"
                    value={draftPageName}
                    onChange={(e) => setDraftPageName(e.target.value)}
                    onBlur={() => commitRename(page.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(page.id);
                      if (e.key === 'Escape') setEditingPageId(null);
                    }}
                    className="text-xs px-1.5 py-0.5 border border-amber-600 rounded bg-white text-neutral-900 w-32 focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectPage(page.id)}
                    onDoubleClick={() => {
                      if (!canEdit) return;
                      setEditingPageId(page.id);
                      setDraftPageName(page.name);
                    }}
                    className="text-xs whitespace-nowrap"
                    title={canEdit ? 'Clique duplo para renomear' : undefined}
                  >
                    {page.name}
                  </button>
                )}
                {canEdit && pages.length > 1 && isActive && !isEditing && (
                  <button
                    type="button"
                    onClick={() => onDeletePage(page.id)}
                    title="Excluir página"
                    className="ml-2 p-0.5 rounded text-neutral-400 hover:text-red-700 hover:bg-red-50"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          {canEdit && (
            <button
              type="button"
              onClick={onAddPage}
              title="Nova página"
              className="h-full px-3 flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-amber-700 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova página</span>
            </button>
          )}
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs text-neutral-500 whitespace-nowrap shrink-0">
          <span className="font-mono tabular-nums">
            {rows.length.toLocaleString('pt-BR')} registros
          </span>
          <span aria-hidden="true">·</span>
          <span>{canEdit ? 'Clique duplo na aba para renomear' : 'Modo somente visualização'}</span>
        </div>
      </div>
    </div>
  );
};
