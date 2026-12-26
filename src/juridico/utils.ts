import type { DeadlineCountType, JuridicoWorkspace } from './types';

export function todayISO(): string {
  const now = new Date();
  return toISODate(now);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function formatDateBR(iso?: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function addDaysISO(baseISO: string, days: number, countType: DeadlineCountType): string {
  const safeDays = Math.max(0, Math.min(3650, Math.floor(days || 0)));
  const current = parseISODate(baseISO);
  if (countType === 'calendar') {
    current.setDate(current.getDate() + safeDays);
    return toISODate(current);
  }
  let added = 0;
  while (added < safeDays) {
    current.setDate(current.getDate() + 1);
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      added += 1;
    }
  }
  return toISODate(current);
}

export function daysUntil(iso: string): number {
  const today = parseISODate(todayISO());
  const target = parseISODate(iso);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function relativeDeadlineLabel(iso: string, completed: boolean): {
  label: string;
  tone: 'done' | 'overdue' | 'today' | 'soon' | 'ok';
} {
  if (completed) return { label: 'Concluído', tone: 'done' };
  const diff = daysUntil(iso);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return { label: abs === 1 ? 'Venceu ontem' : `Atrasado ${abs} dias`, tone: 'overdue' };
  }
  if (diff === 0) return { label: 'Vence hoje', tone: 'today' };
  if (diff === 1) return { label: 'Amanhã', tone: 'soon' };
  if (diff <= 5) return { label: `Em ${diff} dias`, tone: 'soon' };
  return { label: `Em ${diff} dias`, tone: 'ok' };
}

export function formatCurrencyBRL(value: number): string {
  return (Number.isFinite(value) ? value : 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatCompactBRL(value: number): string {
  const v = Number.isFinite(value) ? value : 0;
  if (Math.abs(v) >= 1_000_000) {
    return `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`;
  }
  if (Math.abs(v) >= 1_000) {
    return `R$ ${(v / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
  }
  return formatCurrencyBRL(v);
}

export function shiftISO(offsetDays: number): string {
  const d = parseISODate(todayISO());
  d.setDate(d.getDate() + offsetDays);
  return toISODate(d);
}

export function exportJuridicoJSON(workspace: JuridicoWorkspace): void {
  const json = JSON.stringify(workspace, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bi_visao_juridica_backup_${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDeadlinesCSV(workspace: JuridicoWorkspace): void {
  const caseMap = new Map(workspace.cases.map((c) => [c.id, c]));
  const clientMap = new Map(workspace.clients.map((c) => [c.id, c]));
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headers = ['Título', 'Vencimento', 'Prioridade', 'Status', 'Processo (CNJ)', 'Cliente', 'Observações'];
  const rows = workspace.deadlines.map((dl) => [
    dl.title,
    formatDateBR(dl.dueDate),
    dl.priority,
    dl.completed ? 'Concluído' : 'Pendente',
    dl.caseId ? caseMap.get(dl.caseId)?.cnj ?? '' : '',
    dl.clientId ? clientMap.get(dl.clientId)?.name ?? '' : '',
    dl.notes ?? '',
  ]);
  const csv = `\uFEFF${[headers, ...rows].map((row) => row.map(escape).join(';')).join('\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bi_visao_juridica_prazos_${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCasesCSV(workspace: JuridicoWorkspace): void {
  const clientMap = new Map(workspace.clients.map((c) => [c.id, c]));
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headers = ['CNJ', 'Título', 'Área', 'Status', 'Cliente', 'Parte Contrária', 'Vara / Tribunal', 'Valor da Causa', 'Responsável'];
  const rows = workspace.cases.map((c) => [
    c.cnj,
    c.title,
    c.area,
    c.status,
    c.clientId ? clientMap.get(c.clientId)?.name ?? '' : '',
    c.opposingParty ?? '',
    c.court ?? '',
    c.value.toFixed(2).replace('.', ','),
    c.responsible ?? '',
  ]);
  const csv = `\uFEFF${[headers, ...rows].map((row) => row.map(escape).join(';')).join('\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bi_visao_juridica_processos_${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AREA_COLORS: Record<string, string> = {
  Cível: '#B45309',
  Trabalhista: '#0F766E',
  Família: '#BE123C',
  Tributário: '#1D4ED8',
  Criminal: '#475569',
  Empresarial: '#4F46E5',
  Previdenciário: '#15803D',
};

export const STATUS_COLORS: Record<string, string> = {
  'Em andamento': '#D97706',
  'Aguardando julgamento': '#1D4ED8',
  Suspenso: '#64748B',
  Arquivado: '#94A3B8',
};
