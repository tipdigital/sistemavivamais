// ============================================================
// Tipos TypeScript — Viva+ Santos
// Refletem fielmente o schema do Supabase/PostgreSQL
// ============================================================

export type UserRole = 'admin' | 'proponente' | 'avaliador' | 'gabinete'
export type AgentType = 'PF' | 'PJ'
export type NoticeStatus = 'draft' | 'open' | 'closed' | 'finished'
export type NoticeType = 'chamamento_publico' | 'edital_fomento' | 'premio' | 'concurso' | 'outro'
export type ProposalStatus = 'submitted' | 'in_review' | 'approved' | 'rejected'
export type EventStatus = 'draft' | 'confirmed' | 'cancelled'
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type NotificationType = 'info' | 'warning' | 'success' | 'error'

// ─── Perfil do usuário ────────────────────────────────────────
export interface Profile {
  id: string
  role: UserRole
  full_name: string | null
  phone: string | null
  avatar_url: string | null
  department: string | null
  cpf: string | null
  created_at: string
  updated_at: string
}

// ─── Agente Cultural ─────────────────────────────────────────
export interface CulturalAgent {
  id: string
  profile_id: string
  type: AgentType
  document_number: string
  legal_name: string | null
  bio: string | null
  verified: boolean
  created_at: string
  updated_at: string
}

export interface CulturalAgentWithProfile extends CulturalAgent {
  profiles: Pick<Profile, 'full_name' | 'role'>
}

// ─── Espaço Cultural ─────────────────────────────────────────
export interface Space {
  id: string
  name: string
  type: string
  capacity: number | null
  area_sqm: number | null
  description: string | null
  latitude: number | null
  longitude: number | null
  address: string | null
  amenities: string[] | null
  image_url: string | null
  responsible_name: string | null
  responsible_phone: string | null
  accessibility: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Edital ──────────────────────────────────────────────────
export interface Notice {
  id: string
  notice_number: string | null
  notice_type: NoticeType
  title: string
  description: string | null
  budget: number | null
  max_budget_per_proposal: number | null
  total_slots: number | null
  registration_start: string
  registration_end: string
  result_date: string | null
  target_audience: string | null
  criteria: string | null
  status: NoticeStatus
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface NoticeWithCount extends Notice {
  proposals_count?: number
}

// ─── Proposta / Projeto ───────────────────────────────────────
export interface Proposal {
  id: string
  notice_id: string
  agent_id: string
  title: string
  description: string | null
  budget_requested: number | null
  execution_months: number | null
  status: ProposalStatus
  score: number | null
  evaluator_id: string | null
  evaluator_notes: string | null
  rejection_reason: string | null
  submitted_at: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface ProposalWithRelations extends Proposal {
  notices: Pick<Notice, 'title' | 'notice_number' | 'status'>
  cultural_agents: Pick<CulturalAgent, 'legal_name' | 'type' | 'document_number'>
}

// ─── Evento ──────────────────────────────────────────────────
export interface Event {
  id: string
  proposal_id: string | null
  space_id: string
  organizer_id: string | null
  title: string
  description: string | null
  start_time: string
  end_time: string
  status: EventStatus
  is_public: boolean
  max_attendees: number | null
  category: string | null
  tags: string[] | null
  created_at: string
  updated_at: string
}

export interface EventWithRelations extends Event {
  spaces: Pick<Space, 'name' | 'address' | 'capacity'>
  proposals?: Pick<Proposal, 'title'> | null
}

// ─── Reserva de Espaço ───────────────────────────────────────
export interface SpaceBooking {
  id: string
  space_id: string
  event_id: string | null
  requested_by: string
  purpose: string
  start_time: string
  end_time: string
  attendees_expected: number | null
  status: BookingStatus
  notes: string | null
  approved_by: string | null
  approved_at: string | null
  rejection_reason: string | null
  created_at: string
  updated_at: string
}

export interface SpaceBookingWithRelations extends SpaceBooking {
  spaces: Pick<Space, 'name' | 'address'>
  profiles: Pick<Profile, 'full_name'>
}

// ─── Notificação ─────────────────────────────────────────────
export interface Notification {
  id: string
  user_id: string
  title: string
  body: string
  type: NotificationType
  entity_type: string | null
  entity_id: string | null
  read: boolean
  created_at: string
}

// ─── Audit Log ───────────────────────────────────────────────
export interface AuditLog {
  id: string
  user_id: string | null
  action: 'INSERT' | 'UPDATE' | 'DELETE'
  table_name: string
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  created_at: string
}

// ─── Helpers de label ────────────────────────────────────────
export const NOTICE_STATUS_LABELS: Record<NoticeStatus, string> = {
  draft: 'Rascunho',
  open: 'Aberto',
  closed: 'Encerrado',
  finished: 'Finalizado',
}

export const NOTICE_TYPE_LABELS: Record<NoticeType, string> = {
  chamamento_publico: 'Chamamento Público',
  edital_fomento: 'Edital de Fomento',
  premio: 'Prêmio',
  concurso: 'Concurso',
  outro: 'Outro',
}

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  submitted: 'Inscrita',
  in_review: 'Em Análise',
  approved: 'Aprovada',
  rejected: 'Rejeitada',
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  draft: 'Rascunho',
  confirmed: 'Confirmado',
  cancelled: 'Cancelado',
}

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Aguardando',
  approved: 'Aprovada',
  rejected: 'Rejeitada',
  cancelled: 'Cancelada',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  proponente: 'Proponente',
  avaliador: 'Avaliador',
  gabinete: 'Gabinete',
}

export const SPACE_TYPE_OPTIONS = [
  { value: 'teatro', label: 'Teatro' },
  { value: 'museu', label: 'Museu' },
  { value: 'galeria', label: 'Galeria de Arte' },
  { value: 'auditorio', label: 'Auditório' },
  { value: 'biblioteca', label: 'Biblioteca' },
  { value: 'centro_cultural', label: 'Centro Cultural' },
  { value: 'espaco_aberto', label: 'Espaço Aberto / Praça' },
  { value: 'outro', label: 'Outro' },
]
