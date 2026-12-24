import React, { useRef, useState } from 'react';
import { Key, Link2, Table2, Trash2, Upload } from 'lucide-react';
import type { DataTable, TableRelationship } from '../types/bi';
import { getColumnTypeLabel } from '../utils/dataEngine';

interface ModelViewProps {
  tables: DataTable[];
  relationships: TableRelationship[];
  onMoveTable: (tableId: string, pos: { x: number; y: number }) => void;
  onToggleRelationshipActive: (relId: string) => void;
  onDeleteRelationship: (relId: string) => void;
  onOpenImport?: () => void;
  canEdit?: boolean;
}

const CARD_WIDTH = 228;

export const ModelView: React.FC<ModelViewProps> = ({
  tables,
  relationships,
  onMoveTable,
  onToggleRelationshipActive,
  onDeleteRelationship,
  onOpenImport,
  canEdit = true,
}) => {
  const [selectedRelId, setSelectedRelId] = useState<string | null>(relationships[0]?.id ?? null);
  const draggingRef = useRef<{
    tableId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const selectedRel = relationships.find((r) => r.id === selectedRelId) ?? null;

  const getTableCenter = (table: DataTable, colName: string) => {
    const colIndex = Math.max(
      0,
      table.columns.findIndex((c) => c.key === colName)
    );
    return {
      x: table.position.x + CARD_WIDTH / 2,
      y: table.position.y + 44 + colIndex * 26 + 13,
      left: table.position.x,
      right: table.position.x + CARD_WIDTH,
    };
  };

  const handlePointerDown = (e: React.PointerEvent, table: DataTable) => {
    if (!canEdit) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    draggingRef.current = {
      tableId: table.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: table.position.x,
      origY: table.position.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!canEdit || !draggingRef.current) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    onMoveTable(draggingRef.current.tableId, {
      x: Math.max(20, draggingRef.current.origX + dx),
      y: Math.max(20, draggingRef.current.origY + dy),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const tableMap = new Map(tables.map((t) => [t.id, t]));

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-w-0 lg:min-h-0 bg-[#F3F4F6]">
      {/* Diagram Canvas */}
      <div
        className="flex-1 relative overflow-auto min-w-0 min-h-[380px] lg:min-h-0"
        style={{
          backgroundImage:
            'radial-gradient(#d1d5db 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {tables.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-6">
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Modelo vazio
            </h2>
            <p className="text-sm text-neutral-500 mt-1 max-w-md">
              Importe suas tabelas para visualizar o esquema e os relacionamentos entre campos.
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
        ) : (
        <div className="relative min-w-[1080px] min-h-[620px] w-full h-full">
          {/* SVG Relationship Connectors */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {relationships.map((rel) => {
              const fromT = tableMap.get(rel.fromTableId);
              const toT = tableMap.get(rel.toTableId);
              if (!fromT || !toT) return null;

              const a = getTableCenter(fromT, rel.fromColumn);
              const b = getTableCenter(toT, rel.toColumn);

              const aRightOfB = a.x > b.x;
              const x1 = aRightOfB ? a.left : a.right;
              const x2 = aRightOfB ? b.right : b.left;
              const midX = (x1 + x2) / 2;
              const path = `M ${x1} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${x2} ${b.y}`;
              const isSelected = selectedRelId === rel.id;

              const [cardLeft, cardRight] = rel.cardinality.split(':');

              return (
                <g
                  key={rel.id}
                  className="pointer-events-auto cursor-pointer"
                  onClick={() => setSelectedRelId(rel.id)}
                >
                  {/* Wide invisible hit target */}
                  <path d={path} fill="none" stroke="transparent" strokeWidth={14} />
                  <path
                    d={path}
                    fill="none"
                    stroke={
                      isSelected ? '#D97706' : rel.active ? '#475569' : '#9CA3AF'
                    }
                    strokeWidth={isSelected ? 2.5 : 1.75}
                    strokeDasharray={rel.active ? undefined : '5 4'}
                  />
                  {/* Cardinality markers */}
                  <circle cx={x1} cy={a.y} r={3.5} fill={isSelected ? '#D97706' : '#475569'} />
                  <circle cx={x2} cy={b.y} r={3.5} fill={isSelected ? '#D97706' : '#475569'} />
                  <text
                    x={x1 + (aRightOfB ? -14 : 10)}
                    y={a.y - 7}
                    fontSize={11}
                    fontWeight={600}
                    fill={isSelected ? '#92400E' : '#334155'}
                    fontFamily="JetBrains Mono"
                  >
                    {cardLeft}
                  </text>
                  <text
                    x={x2 + (aRightOfB ? 8 : -14)}
                    y={b.y - 7}
                    fontSize={11}
                    fontWeight={600}
                    fill={isSelected ? '#92400E' : '#334155'}
                    fontFamily="JetBrains Mono"
                  >
                    {cardRight}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Draggable Table Schema Cards */}
          {tables.map((table) => {
            const keyCols = new Set(
              relationships
                .filter((r) => r.fromTableId === table.id || r.toTableId === table.id)
                .map((r) => (r.fromTableId === table.id ? r.fromColumn : r.toColumn))
            );

            return (
              <div
                key={table.id}
                style={{
                  left: table.position.x,
                  top: table.position.y,
                  width: CARD_WIDTH,
                }}
                className="absolute bg-white rounded-md border border-neutral-300 shadow-sm select-none overflow-hidden"
              >
                <div
                  onPointerDown={(e) => handlePointerDown(e, table)}
                  className={`px-3 py-2.5 border-b border-neutral-200 flex items-center justify-between gap-2 ${
                    canEdit ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-default'
                  } ${table.isFact ? 'bg-amber-50' : 'bg-neutral-50'}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Table2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        table.isFact ? 'text-amber-700' : 'text-neutral-500'
                      }`}
                    />
                    <span className="font-display text-xs font-semibold text-neutral-900 truncate">
                      {table.name}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-neutral-500 tabular-nums shrink-0">
                    {table.rows.length}
                  </span>
                </div>

                <div className="divide-y divide-neutral-50">
                  {table.columns.map((col) => {
                    const isKey = keyCols.has(col.key);
                    return (
                      <div
                        key={col.key}
                        className="h-[26px] px-3 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="flex items-center gap-1.5 min-w-0 text-neutral-800">
                          {isKey ? (
                            <Key className="w-3 h-3 text-amber-600 shrink-0" />
                          ) : (
                            <span className="w-3 h-3 inline-block shrink-0" />
                          )}
                          <span className={`truncate ${isKey ? 'font-semibold' : ''}`}>
                            {col.label}
                          </span>
                        </span>
                        <span className="text-[10px] text-neutral-400 shrink-0">
                          {getColumnTypeLabel(col.type)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Right Properties Inspector (stacked below canvas on mobile) */}
      <aside className="w-full lg:w-[264px] bg-white border-t lg:border-t-0 lg:border-l border-neutral-200 flex flex-col shrink-0">
        <div className="h-10 px-4 border-b border-neutral-200 flex items-center shrink-0">
          <span className="font-display text-xs font-semibold text-neutral-900">
            Propriedades do Modelo
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
          <div>
            <div className="text-[11px] font-medium text-neutral-500 mb-2">Resumo do esquema</div>
            <div className="space-y-1.5 text-neutral-700">
              <div className="flex items-center justify-between">
                <span>Tabelas</span>
                <span className="font-mono tabular-nums font-medium">{tables.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Relacionamentos ativos</span>
                <span className="font-mono tabular-nums font-medium">
                  {relationships.filter((r) => r.active).length} / {relationships.length}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100">
            <div className="text-[11px] font-medium text-neutral-500 mb-2">
              Relacionamento selecionado
            </div>
            {selectedRel ? (
              <div className="space-y-3">
                <div className="p-3 rounded-md bg-neutral-50 border border-neutral-200 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-neutral-900">
                    <Link2 className="w-3.5 h-3.5 text-amber-700" />
                    <span>{selectedRel.cardinality}</span>
                  </div>
                  <div className="text-[11px] text-neutral-600 space-y-1">
                    <div>
                      <strong className="text-neutral-800">
                        {tableMap.get(selectedRel.fromTableId)?.name}
                      </strong>
                      .{selectedRel.fromColumn}
                    </div>
                    <div className="text-neutral-400">↓ filtra</div>
                    <div>
                      <strong className="text-neutral-800">
                        {tableMap.get(selectedRel.toTableId)?.name}
                      </strong>
                      .{selectedRel.toColumn}
                    </div>
                  </div>
                </div>

                {canEdit ? (
                  <>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={selectedRel.active}
                        onChange={() => onToggleRelationshipActive(selectedRel.id)}
                        className="rounded border-neutral-300 text-amber-600 focus:ring-amber-600"
                      />
                      <span className="text-neutral-700">Ativar este relacionamento</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        onDeleteRelationship(selectedRel.id);
                        setSelectedRelId(null);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-red-200 text-red-700 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remover relacionamento</span>
                    </button>
                  </>
                ) : (
                  <p className="text-[11px] text-neutral-500">
                    Status: <strong className="text-neutral-800">{selectedRel.active ? 'Ativo' : 'Inativo'}</strong> · Somente visualização
                  </p>
                )}
              </div>
            ) : (
              <p className="text-neutral-500 leading-relaxed">
                {canEdit
                  ? 'Clique em uma linha de conexão no diagrama para inspecionar a cardinalidade ou ativar/desativar o relacionamento. Arraste as tabelas para reorganizar o esquema.'
                  : 'Clique em uma linha de conexão no diagrama para inspecionar os detalhes do relacionamento.'}
              </p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
