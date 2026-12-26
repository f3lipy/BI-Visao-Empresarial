export type TaxRegime =
  | 'Simples Nacional'
  | 'Lucro Presumido'
  | 'Lucro Real'
  | 'MEI';

export type ObligationCategory =
  | 'Federal'
  | 'Estadual'
  | 'Municipal'
  | 'Trabalhista'
  | 'Societária';

export type ObligationStatus =
  | 'Pendente'
  | 'Em elaboração'
  | 'Transmitida'
  | 'Em atraso';

export type ObligationPriority = 'Crítica' | 'Alta' | 'Normal';

export type EntryType = 'Receita' | 'Despesa';

export type EntryStatus = 'Pago' | 'Pendente' | 'Vencido';

export type ClientStatus = 'Ativo' | 'Implantação' | 'Suspenso' | 'Encerrado';

export type ContabilView =
  | 'overview'
  | 'obligations'
  | 'closing'
  | 'cashflow'
  | 'clients'
  | 'profile';

export interface AccountantProfile {
  name: string;
  crc: string;
  firmName: string;
  email: string;
  phone: string;
  city: string;
  updatedAt: string;
}

export interface AccountingClient {
  id: string;
  name: string;
  cnpj?: string;
  regime: TaxRegime;
  activity?: string;
  monthlyFee: number;
  status: ClientStatus;
  contactName?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaxObligation {
  id: string;
  title: string;
  category: ObligationCategory;
  competence: string; // YYYY-MM
  dueDate: string; // YYYY-MM-DD
  priority: ObligationPriority;
  status: ObligationStatus;
  clientId?: string;
  amount?: number;
  protocol?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClosingChecklist {
  conciliacao: boolean;
  balancete: boolean;
  folha: boolean;
  apuracaoFiscal: boolean;
  dre: boolean;
  enviadoCliente: boolean;
}

export interface MonthlyClosing {
  id: string;
  competence: string; // YYYY-MM
  clientId: string;
  checklist: ClosingChecklist;
  notes?: string;
  updatedAt: string;
}

export interface FinancialEntry {
  id: string;
  description: string;
  type: EntryType;
  category: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: EntryStatus;
  clientId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContabilWorkspace {
  profile: AccountantProfile;
  clients: AccountingClient[];
  obligations: TaxObligation[];
  closings: MonthlyClosing[];
  entries: FinancialEntry[];
  updatedAt: string;
}

export const TAX_REGIMES: TaxRegime[] = [
  'Simples Nacional',
  'Lucro Presumido',
  'Lucro Real',
  'MEI',
];

export const CLIENT_STATUSES: ClientStatus[] = [
  'Ativo',
  'Implantação',
  'Suspenso',
  'Encerrado',
];

export const OBLIGATION_CATEGORIES: ObligationCategory[] = [
  'Federal',
  'Estadual',
  'Municipal',
  'Trabalhista',
  'Societária',
];

export const OBLIGATION_STATUSES: ObligationStatus[] = [
  'Pendente',
  'Em elaboração',
  'Transmitida',
  'Em atraso',
];

export const OBLIGATION_PRIORITIES: ObligationPriority[] = [
  'Crítica',
  'Alta',
  'Normal',
];

export const ENTRY_STATUSES: EntryStatus[] = ['Pago', 'Pendente', 'Vencido'];

export const ENTRY_CATEGORIES_INCOME = [
  'Honorários mensais',
  'Abertura / Alteração',
  'Consultoria tributária',
  'Balanço / IRPF',
  'Outras receitas',
];

export const ENTRY_CATEGORIES_EXPENSE = [
  'Folha e encargos',
  'Sistemas e ERP',
  'Aluguel e condomínio',
  'Impostos do escritório',
  'Certificados e taxas',
  'Outras despesas',
];

export const CLOSING_STEPS: { key: keyof ClosingChecklist; label: string; short: string }[] = [
  { key: 'conciliacao', label: 'Conciliação bancária', short: 'Conciliação' },
  { key: 'balancete', label: 'Balancete mensal', short: 'Balancete' },
  { key: 'folha', label: 'Folha / eSocial', short: 'Folha' },
  { key: 'apuracaoFiscal', label: 'Apuração fiscal', short: 'Fiscal' },
  { key: 'dre', label: 'DRE / Relatórios', short: 'DRE' },
  { key: 'enviadoCliente', label: 'Enviado ao cliente', short: 'Enviado' },
];
