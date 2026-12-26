import type { BIWorkspace, ColumnDef, CrossFilter, DataRow } from '../types/bi';
import type { JuridicoWorkspace } from '../juridico/types';
import type { ContabilWorkspace } from '../contabil/types';
import { formatCurrencyBRL as formatBRLJur, formatDateBR as formatDateJur } from '../juridico/utils';
import {
  closingProgress,
  currentCompetence,
  formatCompetenceBR,
  formatCurrencyBRL as formatBRLCont,
  formatDateBR as formatDateCont,
} from '../contabil/utils';

export function buildEmpresarialSummary(
  workspace: BIWorkspace,
  rows: DataRow[],
  columns: ColumnDef[],
  crossFilters: CrossFilter[]
): string {
  const lines: string[] = [];
  lines.push(`Relatório: ${workspace.name}`);
  if (workspace.description) lines.push(`Descrição: ${workspace.description}`);
  lines.push(`Total de tabelas: ${workspace.tables.length}`);
  lines.push(`Registros filtrados no painel atual: ${rows.length}`);

  if (workspace.tables.length > 0) {
    lines.push('\nTabelas:');
    for (const t of workspace.tables) {
      lines.push(
        `- ${t.name}: ${t.rows.length} linhas, colunas: ${t.columns.map((c) => `${c.label} (${c.type})`).join(', ')}`
      );
    }
  }

  if (crossFilters.length > 0) {
    lines.push('\nFiltros cruzados ativos:');
    for (const f of crossFilters) {
      lines.push(`- ${f.label}: ${f.values.join(', ')}`);
    }
  }

  // Summarize up to 6 numeric columns from current filtered rows
  const numericCols = columns
    .filter((c) => c.type === 'number' || c.type === 'currency' || c.type === 'percent')
    .slice(0, 6);
  if (numericCols.length > 0 && rows.length > 0) {
    lines.push('\nResumo numérico (dados filtrados):');
    for (const col of numericCols) {
      let sum = 0;
      let count = 0;
      let min = Infinity;
      let max = -Infinity;
      for (const r of rows) {
        const raw = r[col.key];
        const num = typeof raw === 'number' ? raw : Number(raw);
        if (Number.isFinite(num)) {
          sum += num;
          count += 1;
          if (num < min) min = num;
          if (num > max) max = num;
        }
      }
      if (count > 0) {
        const avg = sum / count;
        lines.push(
          `- ${col.label}: soma=${sum.toFixed(2)}, média=${avg.toFixed(2)}, mín=${min.toFixed(2)}, máx=${max.toFixed(2)} (${count} valores)`
        );
      }
    }
  }

  // Top 5 category distribution for first 2 text columns
  const catCols = columns.filter((c) => c.type === 'text').slice(0, 2);
  if (catCols.length > 0 && rows.length > 0) {
    const primaryNum = numericCols[0];
    for (const col of catCols) {
      const bucket = new Map<string, { count: number; sum: number }>();
      for (const r of rows) {
        const k = String(r[col.key] ?? '(vazio)').slice(0, 50);
        const prev = bucket.get(k) ?? { count: 0, sum: 0 };
        const val = primaryNum ? Number(r[primaryNum.key]) : 0;
        bucket.set(k, {
          count: prev.count + 1,
          sum: prev.sum + (Number.isFinite(val) ? val : 0),
        });
      }
      const top = Array.from(bucket.entries())
        .sort((a, b) => (primaryNum ? b[1].sum - a[1].sum : b[1].count - a[1].count))
        .slice(0, 5);
      lines.push(
        `\nTop 5 por "${col.label}"${primaryNum ? ` (ordenado por ${primaryNum.label})` : ''}:`
      );
      for (const [k, info] of top) {
        lines.push(
          primaryNum
            ? `- ${k}: ${info.count} registros, soma=${info.sum.toFixed(2)}`
            : `- ${k}: ${info.count} registros`
        );
      }
    }
  }

  return lines.join('\n').slice(0, 15_000);
}

export function buildJuridicoSummary(workspace: JuridicoWorkspace): string {
  const { profile, clients, cases, events, deadlines } = workspace;
  const activeCases = cases.filter((c) => c.status !== 'Arquivado');
  const totalValue = activeCases.reduce((sum, c) => sum + (c.value || 0), 0);
  const pendingDeadlines = deadlines.filter((d) => !d.completed);
  const fatalPending = pendingDeadlines.filter((d) => d.priority === 'Fatal');

  const lines: string[] = [
    `Escritório: ${profile.firmName || 'Não informado'}${profile.oab ? ` (OAB ${profile.oab})` : ''}`,
    `Total de clientes: ${clients.length} (${clients.filter((c) => c.type === 'PF').length} PF, ${clients.filter((c) => c.type === 'PJ').length} PJ)`,
    `Total de processos: ${cases.length} (${activeCases.length} ativos)`,
    `Valor em disputa (ativos): ${formatBRLJur(totalValue)}`,
    `Prazos pendentes: ${pendingDeadlines.length} (${fatalPending.length} fatais)`,
    `Compromissos na agenda: ${events.length} (${events.filter((e) => e.status === 'Agendado').length} agendados)`,
  ];

  if (cases.length > 0) {
    const byArea = new Map<string, { count: number; value: number }>();
    for (const c of cases) {
      const prev = byArea.get(c.area) ?? { count: 0, value: 0 };
      byArea.set(c.area, { count: prev.count + 1, value: prev.value + (c.value || 0) });
    }
    lines.push('\nProcessos por área:');
    for (const [area, info] of byArea.entries()) {
      lines.push(`- ${area}: ${info.count} processos, ${formatBRLJur(info.value)}`);
    }

    lines.push('\nAmostra de processos (até 15):');
    for (const c of cases.slice(0, 15)) {
      lines.push(
        `- ${c.cnj} | ${c.title} | ${c.area} | ${c.status} | ${formatBRLJur(c.value)}`
      );
    }
  }

  if (pendingDeadlines.length > 0) {
    lines.push('\nPróximos prazos pendentes:');
    for (const dl of [...pendingDeadlines]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 12)) {
      lines.push(`- ${formatDateJur(dl.dueDate)} | [${dl.priority}] ${dl.title}`);
    }
  }

  const upcomingEvents = events
    .filter((e) => e.status === 'Agendado')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);
  if (upcomingEvents.length > 0) {
    lines.push('\nPróximos compromissos:');
    for (const evt of upcomingEvents) {
      lines.push(
        `- ${formatDateJur(evt.date)} ${evt.startTime} | ${evt.type} (${evt.modality}): ${evt.title}`
      );
    }
  }

  return lines.join('\n').slice(0, 15_000);
}

export function buildContabilSummary(workspace: ContabilWorkspace): string {
  const { profile, clients, obligations, closings, entries } = workspace;
  const activeComp = currentCompetence();
  const activeClients = clients.filter(
    (c) => c.status === 'Ativo' || c.status === 'Implantação'
  );
  const mrr = activeClients.reduce((s, c) => s + (c.monthlyFee || 0), 0);
  const pendingObs = obligations.filter((o) => o.status !== 'Transmitida');
  const overdueObs = pendingObs.filter((o) => o.status === 'Em atraso');
  const compClosings = closings.filter((cl) => cl.competence === activeComp);
  const doneClosings = compClosings.filter(
    (cl) => closingProgress(cl.checklist).percent === 100
  ).length;

  const received = entries
    .filter((e) => e.type === 'Receita' && e.status === 'Pago')
    .reduce((s, e) => s + e.amount, 0);
  const receivable = entries
    .filter((e) => e.type === 'Receita' && e.status !== 'Pago')
    .reduce((s, e) => s + e.amount, 0);
  const expenses = entries
    .filter((e) => e.type === 'Despesa')
    .reduce((s, e) => s + e.amount, 0);

  const lines: string[] = [
    `Escritório: ${profile.firmName || 'Não informado'}${profile.crc ? ` (CRC ${profile.crc})` : ''}`,
    `Empresas: ${clients.length} total (${activeClients.length} ativas/implantação)`,
    `Receita recorrente mensal (honorários MRR): ${formatBRLCont(mrr)}`,
    `Obrigações pendentes: ${pendingObs.length} (${overdueObs.length} em atraso)`,
    `Fechamento ${formatCompetenceBR(activeComp)}: ${doneClosings}/${compClosings.length} concluídos`,
    `Financeiro: Recebido=${formatBRLCont(received)}, A receber=${formatBRLCont(receivable)}, Despesas=${formatBRLCont(expenses)}, Resultado=${formatBRLCont(received + receivable - expenses)}`,
  ];

  if (clients.length > 0) {
    const byRegime = new Map<string, { count: number; fee: number }>();
    for (const c of clients) {
      const prev = byRegime.get(c.regime) ?? { count: 0, fee: 0 };
      byRegime.set(c.regime, { count: prev.count + 1, fee: prev.fee + (c.monthlyFee || 0) });
    }
    lines.push('\nCarteira por regime tributário:');
    for (const [regime, info] of byRegime.entries()) {
      lines.push(`- ${regime}: ${info.count} empresas, ${formatBRLCont(info.fee)}/mês`);
    }
  }

  if (pendingObs.length > 0) {
    const clientMap = new Map(clients.map((c) => [c.id, c.name]));
    lines.push('\nObrigações pendentes (até 12):');
    for (const o of [...pendingObs]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 12)) {
      lines.push(
        `- ${formatDateCont(o.dueDate)} | [${o.status} / ${o.priority}] ${o.title} (${o.category})${o.clientId ? ` — ${clientMap.get(o.clientId) ?? ''}` : ''}${o.amount ? ` | ${formatBRLCont(o.amount)}` : ''}`
      );
    }
  }

  if (compClosings.length > 0) {
    const clientMap = new Map(clients.map((c) => [c.id, c.name]));
    lines.push(`\nStatus dos fechamentos (${formatCompetenceBR(activeComp)}):`);
    for (const cl of compClosings.slice(0, 15)) {
      const p = closingProgress(cl.checklist);
      lines.push(
        `- ${clientMap.get(cl.clientId) ?? 'Empresa'}: ${p.done}/${p.total} (${p.percent}%)`
      );
    }
  }

  return lines.join('\n').slice(0, 15_000);
}
