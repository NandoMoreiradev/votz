import { Category, EntityType, ReportStatus, RecipientType, EventType, UserType, ActiveContext, OrgContextType } from '@votz/shared-types'

export type { ActiveContext, OrgContextType }

export interface OrgProfile {
  id: string
  name: string
  type: OrgContextType
  logoUrl: string | null
  verified: boolean
  role: string
  permissions: string[]
}

export interface MyProfilesResponse {
  personal: {
    id: string
    name: string
    type: UserType
    avatarUrl: string | null
  }
  orgs: OrgProfile[]
}

export type SwitchContextResponse =
  | { requiresMfa: true }
  | { requiresMfaSetup: true }
  | { accessToken: string; ctx: ActiveContext | null }

export interface MfaEnableResponse {
  backupCodes: string[]
}

export interface MfaRegenerateBackupCodesResponse {
  backupCodes: string[]
}

export interface Author {
  id: string
  name: string
  avatarUrl: string | null
}

export interface AdvocacyAuthor {
  id: string
  name: string
  avatarUrl: string | null
}

/** Quem fala na Memória pública: a instituição (ou a moderação), nunca a pessoa da equipe. */
export interface TimelineActorOrg {
  type: 'POLITICIAN' | 'ENTITY' | 'MODERATION'
  id: string | null
  name: string
  avatarUrl?: string | null
}

export interface TimelineEvent {
  id: string
  type: EventType
  content: string
  metadata: unknown
  createdAt: string
  /** Cidadão que escreveu. Vem vazio quando quem fala é uma instituição ou a moderação. */
  author: AdvocacyAuthor | null
  actorOrg?: TimelineActorOrg | null
}

export interface ReportAdvocacy {
  orgType?: 'POLITICIAN' | 'ENTITY'
  orgId?: string
  author: AdvocacyAuthor | null
  createdAt: string
}

/** Compromisso público de um político ou entidade (avocação), no detalhe do relato. */
export interface ReportAdvocacyCard {
  orgType: 'POLITICIAN' | 'ENTITY'
  orgId: string
  name: string
  avatarUrl: string | null
  subtitle: string | null
  message: string | null
  promisedFor: string | null
  createdAt: string
  closedAt: string | null
  closedReason: 'WITHDRAWN' | 'MANDATE_ENDED' | null
}

export interface ReportInvitationCard {
  orgType: 'POLITICIAN' | 'ENTITY'
  orgId: string
  name: string
  avatarUrl: string | null
  subtitle: string | null
  advocated: boolean
  createdAt: string
}

export interface Report {
  id: string
  protocolNumber?: number
  protocol?: string
  title: string
  description: string
  category: Category
  status: ReportStatus
  anonymous: boolean
  latitude: number | null
  longitude: number | null
  normalizedAddress: string | null
  city: string | null
  state: string | null
  neighborhood: string | null
  media: string[]
  /** Só no detalhe: tamanho e moldura das fotos e vídeos (relato aparece inteiro, sem recorte). PDF e áudio ficam só em `media`. */
  mediaItems?: MediaItemDto[]
  pressureScore: number
  recipientType: RecipientType | null
  recipientId: string | null
  createdAt: string
  updatedAt: string
  _count: { votes: number; comments: number; meTooVotes: number }
  author: Author | null
  timeline?: TimelineEvent[]
  advocacy?: ReportAdvocacy | null
  // Só no detalhe: ciclo de vida
  advocacies?: ReportAdvocacyCard[]
  invitations?: ReportInvitationCard[]
  firstResponseAt?: string | null
  resolvedAt?: string | null
  archivedAt?: string | null
  archiveReason?: string | null
  resolutionConfirmedAt?: string | null
  resolvedWithoutEvidence?: boolean
}

export interface ReportsResponse {
  data: Report[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export type CommentMediaType = 'TEXT' | 'AUDIO' | 'VIDEO'

export interface Comment {
  id: string
  content: string
  parentId: string | null
  mediaType: CommentMediaType
  mediaUrl: string | null
  mediaDuration: number | null
  transcript: string | null
  createdAt: string
  updatedAt: string
  author: { id: string; name: string; avatarUrl: string | null }
  _count: { replies: number }
  replies?: Comment[]
}

export interface VoteCounts {
  SUPPORT: number
  ME_TOO: number
}

export interface AuthUser {
  id: string
  name: string
  email: string
  type: UserType
  verified: boolean
  reputation: number
  avatarUrl: string | null
  emailVerified: boolean
  mfaEnabled: boolean
  hasPassword?: boolean
  termsAcceptedAt?: string | null
  termsVersion?: string | null
  privacyVersion?: string | null
  ageConfirmedAt?: string | null
  createdAt: string
}

export interface AuthResponse {
  user: AuthUser
  accessToken: string
}

export interface UserProfile {
  id: string
  name: string
  username?: string | null
  type: UserType
  verified: boolean
  reputation: number
  avatarUrl: string | null
  coverUrl?: string | null
  followersCount?: number
  bio?: string
  createdAt: string
  _count: { reports: number; votes: number; comments: number }
}

export interface UserReport {
  id: string
  title: string
  category: Category
  status: ReportStatus
  city: string | null
  state: string | null
  pressureScore: number
  createdAt: string
  _count: { votes: number; comments: number }
}

export interface UserReportsResponse {
  data: UserReport[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CategoryStat {
  category: Category
  count: number
}

export interface MonthlyVolumeDatum {
  month: string
  count: number
}

export interface ProfileMetrics {
  responseRate: number
  resolutionRate: number
  contestationRate: number
  /** Só no político: contestações que a moderação aceitou, cidadãos que confirmaram e compromissos cumpridos. */
  disputesUpheldRate?: number
  confirmedRate?: number
  commitmentRate?: number
  trustBadge: boolean
  classification: string
}

export type { EntityPlan, PoliticianPlan } from '@votz/shared-types'
import type { EntityPlan, PoliticianPlan, MediaItemDto } from '@votz/shared-types'
export type PoliticianStatus = 'ATIVO' | 'ENCERRADO' | 'AFASTADO'

export interface Entity {
  id: string
  legalName: string
  cnpj: string | null
  ibgeCode: string | null
  type: EntityType
  verified: boolean
  votzScore: number
  plan: EntityPlan
  slaHours: Record<string, number> | null
  city: string | null
  state: string | null
  logoUrl: string | null
  coverUrl?: string | null
  followersCount?: number
  website: string | null
  createdAt: string
  stats?: {
    total: number
    resolved: number
    byStatus: Record<string, number>
    byCategory: CategoryStat[]
  }
  monthlyVolume?: MonthlyVolumeDatum[]
  metrics?: ProfileMetrics
}

export interface EntityListItem extends Omit<Entity, 'stats' | 'monthlyVolume' | 'metrics'> {}

export interface EntitiesResponse {
  data: EntityListItem[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

/** Avocações: o que o político ASSUMIU (separado do que ele recebeu). */
export interface MandatometerCommitments {
  total: number
  fulfilled: number
  inProgress: number
  overdue: number
  withdrawn: number
  abandoned: number
}

export interface Mandatometer {
  total: number
  resolved: number
  inProgress: number
  open: number
  disputed: number
  archived?: number
  responded?: number
  confirmed?: number
  disputesUpheld?: number
  byStatus: Record<string, number>
  byCategory: CategoryStat[]
  commitments?: MandatometerCommitments
  frozenAt?: string
}

export interface PoliticianParty {
  id: string
  name: string
  abbreviation: string
  number: number
  logoUrl: string | null
}

export interface Politician {
  id: string
  name: string
  party: PoliticianParty
  office: string
  status: PoliticianStatus
  termStart: string
  termEnd: string
  electoralZone: string
  state: string
  city: string | null
  avatarUrl: string | null
  coverUrl?: string | null
  followersCount?: number
  website: string | null
  verified: boolean
  plan: PoliticianPlan
  mandatometer: Mandatometer | null
  monthlyVolume?: MonthlyVolumeDatum[]
  metrics?: ProfileMetrics
  createdAt: string
}

export interface PoliticiansResponse {
  data: Politician[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export interface CompanyBranch {
  id: string
  name: string
  address?: string
  city: string
  state: string
}

export interface Company {
  id: string
  legalName: string
  tradeName: string
  cnpj: string
  sector: string
  size: string
  verified: boolean
  plan: string
  votzScore: number
  slaHours: number
  logoUrl: string | null
  coverUrl?: string | null
  followersCount?: number
  website: string | null
  createdAt: string
  branches: CompanyBranch[]
  stats?: {
    total: number
    resolved: number
    byStatus: Record<string, number>
    byCategory: CategoryStat[]
  }
  monthlyVolume?: MonthlyVolumeDatum[]
  metrics?: ProfileMetrics
}

export interface CompanyListItem extends Omit<Company, 'stats' | 'monthlyVolume' | 'metrics'> {}

export interface CompaniesResponse {
  data: CompanyListItem[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export interface SimilarReport {
  id: string
  title: string
  description: string
  category: string
  status: string
  city: string | null
  state: string | null
  createdAt: string
  pressureScore: number
  score: number
  sources: string[]
}

export type LoginResponse =
  | { requiresMfa: false; requiresMfaSetup: false; user: AuthUser; accessToken: string }
  | { requiresMfa: true; requiresMfaSetup: false; mfaToken: string }
  | { requiresMfa: false; requiresMfaSetup: true; mfaSetupToken: string }

export interface MfaSetupResponse {
  secret: string
  otpauthUrl: string
  qrCode: string
}

export interface MfaEnableForcedResponse {
  backupCodes: string[]
  accessToken: string
  user: AuthUser
}

export interface FollowerPolitician {
  id: string
  name: string
  office: string
  state: string
}

export interface FollowerEntity {
  id: string
  legalName: string
  type: string
}

export interface FollowersResponse {
  count: number
  politicians: FollowerPolitician[]
  entities: FollowerEntity[]
}

// ==================== DEBATES ====================

export type DebateStatus = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELLED'
export type InviteStatus = 'PENDING' | 'CONFIRMED' | 'DECLINED'
export type ParticipantRole = 'MODERATOR' | 'DEBATER'
export type ReactionType = 'APPLAUSE' | 'FIRE' | 'POSITIVE' | 'QUESTION' | 'DISAGREEMENT'

export interface DebateParticipantPolitician {
  id: string
  name: string
  avatarUrl: string | null
  office: string
  party: { abbreviation: string }
}

export interface DebateParticipant {
  id: string
  politicianId: string
  role: ParticipantRole
  inviteStatus: InviteStatus
  createdAt: string
  /** Live do próprio debatedor ("Assistir pelo canal de X"), se ele colocou. */
  youtubeVideoId: string | null
  youtubeChannelTitle: string | null
  politician: DebateParticipantPolitician
}

export interface DebateQuestion {
  id: string
  debateId: string
  text: string
  upvotes: number
  answered: boolean
  createdAt: string
  author: { id: string; name: string; avatarUrl: string | null }
}

export interface DebateMessage {
  id: string
  debateId: string
  text: string
  createdAt: string
  author: { id: string; name: string; avatarUrl: string | null }
}

export interface DebatePollOption {
  id: string
  text: string
  totalVotes: number
}

export interface DebatePoll {
  id: string
  debateId: string
  question: string
  active: boolean
  createdAt: string
  options: DebatePollOption[]
}

export interface Debate {
  id: string
  title: string
  description: string | null
  scheduledFor: string
  status: DebateStatus
  livekitRoomName: string | null
  hlsUrl: string | null
  recordingUrl: string | null
  viewerCount: number
  chatCooldownSecs: number
  /** Como o debate é transmitido. Debates antigos usam LIVEKIT; os novos, a live do YouTube. */
  streamProvider: StreamProvider
  youtubeVideoId: string | null
  youtubeChannelId: string | null
  youtubeChannelTitle: string | null
  /** Anfitrião: um dos dois vem preenchido. Político em `creator`, entidade em `hostEntity`. */
  creatorId: string | null
  creator: DebateParticipantPolitician | null
  hostEntityId: string | null
  hostEntity: DebateHostEntity | null
  participants: DebateParticipant[]
  createdAt: string
  updatedAt: string
}

export type StreamProvider = 'LIVEKIT' | 'YOUTUBE'

export interface DebateHostEntity {
  id: string
  legalName: string
  logoUrl: string | null
  type: string
}

export interface YoutubeChannel {
  id: string
  orgType: 'POLITICIAN' | 'ENTITY' | 'COMPANY'
  orgId: string
  channelId: string
  title: string
  /** Código para colar na descrição do canal. */
  verificationCode: string
  verifiedAt: string | null
  createdAt: string
}

export interface DebatesResponse {
  data: Debate[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

// ==================== PUBLICAÇÕES & PAUTAS CÍVICAS ====================

export type {
  CivicTopicSummaryDto,
  EmbeddedDebateDto,
  EmbeddedDebatePollDto,
  EmbeddedPropostaDto,
  EmbeddedReportDto,
  FeedSortMode,
  GifSearchItem,
  PostAuthorInfo,
  PostCommentDto,
  PostDto,
  PostPollDto,
  PostPollOptionDto,
  PostQuoteDto,
} from '@votz/shared-types'

import type {
  CivicTopicSummaryDto,
  FeedSuggestions,
  GifSearchItem,
  PostDto,
} from '@votz/shared-types'

export interface PostsResponse {
  data: PostDto[]
  /** "Para você" para quem segue poucas contas: cartão de políticos e entidades da cidade (só na página 1). */
  suggestions?: FeedSuggestions | null
  /** O cartão entra depois deste número de itens. */
  suggestionsAfter?: number
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface GifSearchResponse {
  enabled: boolean
  provider: 'klipy' | 'giphy' | null
  items: GifSearchItem[]
  next: string | null
}

export interface TopicDetailResponse {
  topic: CivicTopicSummaryDto
  reports: Array<{
    id: string
    title: string
    description: string
    category: Category
    status: ReportStatus
    city: string | null
    state: string | null
    pressureScore: number
    media: string[]
    createdAt: string
    _count: { votes: number; comments: number }
  }>
  debates: Array<{
    id: string
    title: string
    description: string | null
    status: string
    scheduledFor: string
    viewerCount: number
    /** Político anfitrião. Nulo quando quem organiza é uma entidade (veja `hostEntity`). */
    creator: { id: string; name: string; avatarUrl: string | null } | null
    hostEntity: { id: string; legalName: string; logoUrl: string | null } | null
  }>
  topCities: Array<{ name: string; count: number }>
  following: boolean
}
