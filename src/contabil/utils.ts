import type { ClosingChecklist, ContabilWorkspace } from './types';

export function todayISO(): string {
  const now = new Date();
  return toISODate(now);
}

export function currentCompetence(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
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

export function shiftISO(offsetDays: number): string {
  const d = parseISODate(todayISO());
  d.setDate(d.getDate() + offsetDays);
  return toISODate(d);
}

export function formatDateBR(iso?: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const MONTH_SHORT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

export function formatCompetenceBR(comp?: string): string {
  if (!comp) return '—';
  const [y, m] = comp.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return comp;
  return `${MONTH_SHORT[m - 1]}/${y}`;
}

export function daysUntil(iso: string): number {
  const today = parseISODate(todayISO());
  const target = parseISODate(iso);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function relativeDueLabel(iso: string, transmitted: boolean): {
  label: string;
  tone: 'done' | 'overdue' | 'today' | 'soon' | 'ok';
} {
  if (transmitted) return { label: 'Transmitida', tone: 'done' };
  const diff = daysUntil(iso);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return { label: abs === 1 ? 'Venceu ontem' : `Atrasada ${abs} dias`, tone: 'overdue' };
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

export function closingProgress(checklist: ClosingChecklist): {
  done: number;
  total: number;
  percent: number;
} {
  const vals = Object.values(checklist);
  const done = vals.filter(Boolean).length;
  const total = vals.length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export type TaxSimulatorProfile =
  | 'simples_i'
  | 'simples_iii'
  | 'simples_v'
  | 'presumido_comercio'
  | 'presumido_servico'
  | 'mei';

export function estimateTax(
  monthlyRevenue: number,
  profile: TaxSimulatorProfile
): {
  label: string;
  effectiveRate: number;
  estimatedTax: number;
  note: string;
} {
  const rev = Math.max(0, Number.isFinite(monthlyRevenue) ? monthlyRevenue : 0);
  const rbt12 = rev * 12;

  switch (profile) {
    case 'mei': {
      const fixed = 81.9;
      return {
        label: 'MEI (DAS fixo)',
        effectiveRate: rev > 0 ? (fixed / rev) * 100 : 0,
        estimatedTax: fixed,
        note: 'Valor fixo de referência mensal (sujeito ao salário mínimo vigente e atividade).',
      };
    }
    case 'simples_i': {
      // Faixas simplificadas Anexo I (Comércio)
      const rate =
        rbt12 <= 180_000 ? 4.0 :
        rbt12 <= 360_000 ? 5.6 :
        rbt12 <= 720_000 ? 7.6 :
        rbt12 <= 1_800_000 ? 9.5 :
        rbt12 <= 3_600_000 ? 11.4 : 14.2;
      return {
        label: 'Simples Nacional — Anexo I (Comércio)',
        effectiveRate: rate,
        estimatedTax: rev * (rate / 100),
        note: `Estimativa baseada em RBT12 projetada de ${formatCompactBRL(rbt12)}.`,
      };
    }
    case 'simples_iii': {
      // Faixas simplificadas Anexo III (Serviços)
      const rate =
        rbt12 <= 180_000 ? 6.0 :
        rbt12 <= 360_000 ? 8.6 :
        rbt12 <= 720_000 ? 10.9 :
        rbt12 <= 1_800_000 ? 13.5 :
        rbt12 <= 3_600_000 ? 16.5 : 21.0;
      return {
        label: 'Simples Nacional — Anexo III (Serviços)',
        effectiveRate: rate,
        estimatedTax: rev * (rate / 100),
        note: `Estimativa baseada em RBT12 projetada de ${formatCompactBRL(rbt12)}.`,
      };
    }
    case 'simples_v': {
      const rate =
        rbt12 <= 180_000 ? 15.5 :
        rbt12 <= 360_000 ? 16.8 :
        rbt12 <= 720_000 ? 18.2 :
        rbt12 <= 1_800_000 ? 19.6 :
        rbt12 <= 3_600_000 ? 21.8 : 24.5;
      return {
        label: 'Simples Nacional — Anexo V (Serviços)',
        effectiveRate: rate,
        estimatedTax: rev * (rate / 100),
        note: 'Sujeito à redução via Fator R (folha ≥ 28% da receita bruta).',
      };
    }
    case 'presumido_comercio': {
      // PIS 0,65% + COFINS 3% + IRPJ efet. 1,2% + CSLL efet. 1,08% = ~5,93% federal (sem ICMS)
      const rate = 5.93;
      return {
        label: 'Lucro Presumido — Comércio (Federal)',
        effectiveRate: rate,
        estimatedTax: rev * (rate / 100),
        note: 'Tributos federais (PIS, COFINS, IRPJ e CSLL), sem considerar ICMS/adicional de IRPJ.',
      };
    }
    case 'presumido_servico': {
      // PIS 0,65% + COFINS 3% + IRPJ efet. 4,8% + CSLL efet. 2,88% + ISS ref. 3% = ~14,33%
      const rate = 14.33;
      return {
        label: 'Lucro Presumido — Serviços (c/ ISS 3%)',
        effectiveRate: rate,
        estimatedTax: rev * (rate / 100),
        note: 'PIS, COFINS, IRPJ, CSLL e ISS estimado de 3% (varia de 2% a 5% por município).',
      };
    }
  }
}

function escapeCSV(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportContabilJSON(workspace: ContabilWorkspace): void {
  triggerDownload(
    JSON.stringify(workspace, null, 2),
    `bi_visao_contabil_backup_${todayISO()}.json`,
    'application/json;charset=utf-8;'
  );
}

export function exportClientsCSV(workspace: ContabilWorkspace): void {
  const headers = [
    'Razão Social',
    'CNPJ',
    'Regime Tributário',
    'Atividade',
    'Status',
    'Honorário Mensal',
    'Contato',
    'E-mail',
    'Telefone',
    'Cidade',
    'UF',
  ];
  const rows = workspace.clients.map((c) => [
    c.name,
    c.cnpj ?? '',
    c.regime,
    c.activity ?? '',
    c.status,
    c.monthlyFee.toFixed(2).replace('.', ','),
    c.contactName ?? '',
    c.email ?? '',
    c.phone ?? '',
    c.city ?? '',
    c.state ?? '',
  ]);
  const csv = `\uFEFF${[headers, ...rows].map((r) => r.map(escapeCSV).join(';')).join('\n')}`;
  triggerDownload(csv, `bi_visao_contabil_clientes_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportObligationsCSV(workspace: ContabilWorkspace): void {
  const clientMap = new Map(workspace.clients.map((c) => [c.id, c.name]));
  const headers = [
    'Obrigação',
    'Categoria',
    'Competência',
    'Vencimento',
    'Prioridade',
    'Status',
    'Cliente',
    'Valor Estimado',
    'Protocolo',
    'Observações',
  ];
  const rows = workspace.obligations.map((o) => [
    o.title,
    o.category,
    formatCompetenceBR(o.competence),
    formatDateBR(o.dueDate),
    o.priority,
    o.status,
    o.clientId ? clientMap.get(o.clientId) ?? '' : '',
    o.amount ? o.amount.toFixed(2).replace('.', ',') : '',
    o.protocol ?? '',
    o.notes ?? '',
  ]);
  const csv = `\uFEFF${[headers, ...rows].map((r) => r.map(escapeCSV).join(';')).join('\n')}`;
  triggerDownload(csv, `bi_visao_contabil_obrigacoes_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportCashflowCSV(workspace: ContabilWorkspace): void {
  const clientMap = new Map(workspace.clients.map((c) => [c.id, c.name]));
  const headers = [
    'Descrição',
    'Tipo',
    'Categoria',
    'Vencimento',
    'Status',
    'Valor',
    'Cliente',
    'Observações',
  ];
  const rows = workspace.entries.map((e) => [
    e.description,
    e.type,
    e.category,
    formatDateBR(e.dueDate),
    e.status,
    e.amount.toFixed(2).replace('.', ','),
    e.clientId ? clientMap.get(e.clientId) ?? '' : '',
    e.notes ?? '',
  ]);
  const csv = `\uFEFF${[headers, ...rows].map((r) => r.map(escapeCSV).join(';')).join('\n')}`;
  triggerDownload(csv, `bi_visao_contabil_financeiro_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
}

export const REGIME_COLORS: Record<string, string> = {
  'Simples Nacional': '#0F766E',
  'Lucro Presumido': '#1D4ED8',
  'Lucro Real': '#0F172A',
  MEI: '#D97706',
};

export const CATEGORY_COLORS: Record<string, string> = {
  Federal: '#0F766E',
  Estadual: '#1D4ED8',
  Municipal: '#D97706',
  Trabalhista: '#BE123C',
  Societária: '#475569',
};

export const OBLIGATION_STATUS_COLORS: Record<string, string> = {
  Pendente: '#D97706',
  'Em elaboração': '#1D4ED8',
  Transmitida: '#0F766E',
  'Em atraso': '#BE123C',
};
