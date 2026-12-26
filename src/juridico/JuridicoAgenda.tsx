import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  EVENT_MODALITIES,
  EVENT_STATUSES,
  EVENT_TYPES,
  type AgendaEvent,
  type EventModality,
  type EventStatus,
  type EventType,
  type LegalCase,
  type LegalClient,
} from './types';
import { formatDateBR, todayISO, toISODate } from './utils';

interface JuridicoAgendaProps {
  events: AgendaEvent[];
  cases: LegalCase[];
  clients: LegalClient[];
  onSaveEvent: (event: AgendaEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const JuridicoAgenda: React.FC<JuridicoAgendaProps> = ({
  events,
  cases,
  clients,
  onSaveEvent,
  onDeleteEvent,
}) => {
  const now = new Date();
  const [cursorYear, setCursorYear] = useState(now.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editing, setEditing] = useState<AgendaEvent | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EventType>('Audiência');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [modality, setModality] = useState<EventModality>('Presencial');
  const [location, setLocation] = useState('');
  const [caseId, setCaseId] = useState('');
  const [clientId, setClientId] = useState('');
  const [status, setStatus] = useState<EventStatus>('Agendado');
  const [notes, setNotes] = useState('');

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);
  const caseMap = useMemo(() => new Map(cases.map((c) => [c.id, c.cnj])), [cases]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(cursorYear, cursorMonth, 1);
    const startOffset = firstDay.getDay();
    const totalDays = new Date(cursorYear, cursorMonth + 1, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      cells.push({ iso: toISODate(new Date(cursorYear, cursorMonth, d)), day: d });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const eventCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const evt of events) {
      map.set(evt.date, (map.get(evt.date) ?? 0) + 1);
    }
    return map;
  }, [events]);

  const filteredEvents = useMemo(
    () =>
      [...events]
        .filter((e) => (selectedDate ? e.date === selectedDate : true))
        .filter((e) => (typeFilter === 'ALL' ? true : e.type === typeFilter))
        .filter((e) => (statusFilter === 'ALL' ? true : e.status === statusFilter))
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [events, selectedDate, typeFilter, statusFilter]
  );

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setTitle('');
    setType('Audiência');
    setDate(presetDate ?? selectedDate ?? todayISO());
    setStartTime('09:00');
    setEndTime('10:00');
    setModality('Presencial');
    setLocation('');
    setCaseId('');
    setClientId('');
    setStatus('Agendado');
    setNotes('');
    setShowModal(true);
  };

  const openEdit = (evt: AgendaEvent) => {
    setEditing(evt);
    setTitle(evt.title);
    setType(evt.type);
    setDate(evt.date);
    setStartTime(evt.startTime);
    setEndTime(evt.endTime);
    setModality(evt.modality);
    setLocation(evt.location ?? '');
    setCaseId(evt.caseId ?? '');
    setClientId(evt.clientId ?? '');
    setStatus(evt.status);
    setNotes(evt.notes ?? '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const nowISO = new Date().toISOString();
    onSaveEvent({
      id: editing?.id ?? `evt_${Date.now()}`,
      title: trimmed,
      type,
      date,
      startTime,
      endTime,
      modality,
      location: location.trim() || undefined,
      caseId: caseId || undefined,
      clientId: clientId || undefined,
      status,
      notes: notes.trim() || undefined,
      createdAt: editing?.createdAt ?? nowISO,
      updatedAt: nowISO,
    });
    setShowModal(false);
  };

  const goPrevMonth = () => {
    if (cursorMonth === 0) {
      setCursorMonth(11);
      setCursorYear((y) => y - 1);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (cursorMonth === 11) {
      setCursorMonth(0);
      setCursorYear((y) => y + 1);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const today = todayISO();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Agenda e audiências
          </h2>
          <p className="text-xs text-neutral-500">
            Controle de audiências, reuniões, atendimentos, diligências e sustentações orais.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo compromisso</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Monthly Calendar */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-md p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-neutral-900">
              {MONTH_NAMES[cursorMonth]} de {cursorYear}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Mês anterior"
                className="p-1.5 rounded hover:bg-neutral-100 text-neutral-600"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = new Date();
                  setCursorYear(t.getFullYear());
                  setCursorMonth(t.getMonth());
                  setSelectedDate(todayISO());
                }}
                className="px-2 py-1 text-[11px] font-medium rounded border border-neutral-200 hover:bg-neutral-50"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Próximo mês"
                className="p-1.5 rounded hover:bg-neutral-100 text-neutral-600"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-[11px] font-medium text-neutral-400 py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell.iso || !cell.day) {
                return <div key={`empty_${idx}`} className="h-10" />;
              }
              const count = eventCountByDate.get(cell.iso) ?? 0;
              const isSelected = selectedDate === cell.iso;
              const isToday = today === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() =>
                    setSelectedDate((prev) => (prev === cell.iso ? null : cell.iso))
                  }
                  className={`h-10 rounded-md flex flex-col items-center justify-center text-xs font-mono tabular-nums transition-colors relative ${
                    isSelected
                      ? 'bg-[#1f242e] text-white font-semibold'
                      : isToday
                      ? 'bg-amber-50 text-amber-900 border border-amber-300 font-semibold'
                      : 'hover:bg-neutral-100 text-neutral-700'
                  }`}
                >
                  <span>{cell.day}</span>
                  {count > 0 && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        isSelected ? 'bg-amber-400' : 'bg-amber-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
              <span className="text-neutral-600">
                Filtrando dia <strong className="font-mono">{formatDateBR(selectedDate)}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="text-amber-700 hover:text-amber-900 font-medium"
              >
                Limpar dia
              </button>
            </div>
          )}
        </div>

        {/* Event List */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 flex flex-wrap items-center gap-2 justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filtrar por tipo"
                className="text-xs border border-neutral-200 rounded-md px-2.5 py-1.5 bg-white text-neutral-700"
              >
                <option value="ALL">Todos os tipos</option>
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por status"
                className="text-xs border border-neutral-200 rounded-md px-2.5 py-1.5 bg-white text-neutral-700"
              >
                <option value="ALL">Todos os status</option>
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-[11px] text-neutral-500">
              {filteredEvents.length} compromisso(s)
            </span>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="w-7 h-7 text-neutral-300 mx-auto" />
              <p className="text-xs text-neutral-500 mt-2">
                Nenhum compromisso encontrado para o filtro selecionado.
              </p>
              <button
                type="button"
                onClick={() => openCreate(selectedDate ?? undefined)}
                className="mt-3 text-xs font-medium text-amber-700 hover:text-amber-900"
              >
                Agendar compromisso
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {filteredEvents.map((evt) => {
                const statusClass =
                  evt.status === 'Concluído'
                    ? 'text-teal-800 bg-teal-50 border-teal-200'
                    : evt.status === 'Cancelado'
                    ? 'text-neutral-500 bg-neutral-100 border-neutral-200'
                    : 'text-amber-900 bg-amber-50 border-amber-200';
                return (
                  <li key={evt.id} className="p-4 hover:bg-neutral-50/70 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#1f242e] tabular-nums">
                            {formatDateBR(evt.date)} · {evt.startTime}–{evt.endTime}
                          </span>
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${statusClass}`}>
                            {evt.status}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-neutral-950 mt-1">
                          {evt.title}
                        </h4>
                        <div className="text-xs text-neutral-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{evt.type}</span>
                          <span>·</span>
                          <span>{evt.modality}</span>
                          {evt.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {evt.location}
                            </span>
                          )}
                        </div>
                        {(evt.clientId || evt.caseId) && (
                          <div className="text-[11px] text-neutral-600 mt-1 font-mono">
                            {evt.clientId ? clientMap.get(evt.clientId) : ''}
                            {evt.clientId && evt.caseId ? ' · ' : ''}
                            {evt.caseId ? caseMap.get(evt.caseId) : ''}
                          </div>
                        )}
                        {evt.notes && (
                          <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">
                            {evt.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(evt)}
                          aria-label="Editar compromisso"
                          className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(evt.id)}
                          aria-label="Remover compromisso"
                          className="p-1.5 rounded text-neutral-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-lg border border-neutral-200 shadow-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-neutral-950">
                {editing ? 'Editar compromisso' : 'Novo compromisso'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded hover:bg-neutral-100 text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Audiência de Instrução — 2ª Vara Cível"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Tipo</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as EventType)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Modalidade</label>
                  <select
                    value={modality}
                    onChange={(e) => setModality(e.target.value as EventModality)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {EVENT_MODALITIES.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EventStatus)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    {EVENT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Data *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Início *</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Término *</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Local ou link da sala virtual
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Endereço do fórum ou URL da videoconferência"
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Cliente</label>
                  <select
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    <option value="">Nenhum</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">Processo</label>
                  <select
                    value={caseId}
                    onChange={(e) => setCaseId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-neutral-200 rounded-md bg-white"
                  >
                    <option value="">Nenhum</option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>{c.cnj} — {c.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-md resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700"
                >
                  {editing ? 'Salvar alterações' : 'Adicionar compromisso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
