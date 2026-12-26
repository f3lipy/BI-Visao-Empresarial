export type LegalArea =
  | 'Cível'
  | 'Trabalhista'
  | 'Família'
  | 'Tributário'
  | 'Criminal'
  | 'Empresarial'
  | 'Previdenciário';

export type CaseStatus =
  | 'Em andamento'
  | 'Aguardando julgamento'
  | 'Suspenso'
  | 'Arquivado';

export type EventType =
  | 'Audiência'
  | 'Reunião'
  | 'Atendimento'
  | 'Diligência'
  | 'Sustentação';

export type EventModality = 'Presencial' | 'Virtual' | 'Telefone';

export type EventStatus = 'Agendado' | 'Concluído' | 'Cancelado';

export type DeadlinePriority = 'Fatal' | 'Alta' | 'Normal';

export type DeadlineCountType = 'business' | 'calendar';

export type JuridicoView =
  | 'overview'
  | 'agenda'
  | 'deadlines'
  | 'cases'
  | 'clients'
  | 'profile';

export interface LawyerProfile {
  name: string;
  oab: string;
  firmName: string;
  email: string;
  phone: string;
  city: string;
  updatedAt: string;
}

export interface LegalClient {
  id: string;
  name: string;
  type: 'PF' | 'PJ';
  document?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CaseUpdate {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
}

export interface LegalCase {
  id: string;
  cnj: string;
  title: string;
  clientId?: string;
  opposingParty?: string;
  area: LegalArea;
  court?: string;
  status: CaseStatus;
  value: number;
  responsible?: string;
  notes?: string;
  updates: CaseUpdate[];
  createdAt: string;
  updatedAt: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  type: EventType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  modality: EventModality;
  location?: string;
  caseId?: string;
  clientId?: string;
  status: EventStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Deadline {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  baseDate?: string; // YYYY-MM-DD
  daysCount?: number;
  countType?: DeadlineCountType;
  priority: DeadlinePriority;
  caseId?: string;
  clientId?: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JuridicoWorkspace {
  profile: LawyerProfile;
  clients: LegalClient[];
  cases: LegalCase[];
  events: AgendaEvent[];
  deadlines: Deadline[];
  updatedAt: string;
}

export const LEGAL_AREAS: LegalArea[] = [
  'Cível',
  'Trabalhista',
  'Família',
  'Tributário',
  'Criminal',
  'Empresarial',
  'Previdenciário',
];

export const CASE_STATUSES: CaseStatus[] = [
  'Em andamento',
  'Aguardando julgamento',
  'Suspenso',
  'Arquivado',
];

export const EVENT_TYPES: EventType[] = [
  'Audiência',
  'Reunião',
  'Atendimento',
  'Diligência',
  'Sustentação',
];

export const EVENT_MODALITIES: EventModality[] = ['Presencial', 'Virtual', 'Telefone'];

export const EVENT_STATUSES: EventStatus[] = ['Agendado', 'Concluído', 'Cancelado'];

export const DEADLINE_PRIORITIES: DeadlinePriority[] = ['Fatal', 'Alta', 'Normal'];
