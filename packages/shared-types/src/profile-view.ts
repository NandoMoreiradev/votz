/**
 * Regras das telas de perfil (cidadão, político, entidade e empresa), iguais no web e no celular.
 *
 * Web e celular só desenham: quem decide o que aparece (seguir, mensagem, relatar, editar,
 * reivindicar, abas) é esta função. Mudou uma regra aqui, mudou nas duas plataformas.
 */

import { getCategoryLabel } from './categories'

export type ProfileKind = 'users' | 'politicians' | 'entities' | 'companies'
export type ProfileOrgType = 'POLITICIAN' | 'ENTITY' | 'COMPANY'
export type PoliticianMandateStatus = 'ATIVO' | 'ENCERRADO' | 'AFASTADO'
export type ProfileTab = 'posts' | 'reports' | 'propostas' | 'debates'

export const PROFILE_ORG_TYPE: Record<Exclude<ProfileKind, 'users'>, ProfileOrgType> = {
  politicians: 'POLITICIAN',
  entities: 'ENTITY',
  companies: 'COMPANY',
}

export const PROFILE_KIND_BY_ORG_TYPE: Record<ProfileOrgType, Exclude<ProfileKind, 'users'>> = {
  POLITICIAN: 'politicians',
  ENTITY: 'entities',
  COMPANY: 'companies',
}

/** Abas de cada tipo de perfil, na ordem em que aparecem. */
export const PROFILE_TABS: Record<ProfileKind, readonly ProfileTab[]> = {
  users: ['posts', 'reports'],
  politicians: ['reports', 'posts', 'propostas', 'debates'],
  entities: ['reports', 'posts'],
  companies: ['reports', 'posts'],
}

export const PROFILE_TAB_LABELS: Record<ProfileTab, string> = {
  posts: 'Publicações',
  reports: 'Relatos',
  propostas: 'Propostas',
  debates: 'Debates',
}

/** Texto mostrado quando não dá para mandar relato a um político fora do exercício do mandato. */
export const REPORT_BLOCKED_REASON: Record<Exclude<PoliticianMandateStatus, 'ATIVO'>, string> = {
  ENCERRADO: 'O mandato terminou. Não dá para mandar relato novo a este político.',
  AFASTADO: 'Este político está afastado do mandato. Não dá para mandar relato novo agora.',
}

export interface ProfileViewerContext {
  /** Pessoa logada; nulo para visitante. */
  userId: string | null
  /** Perfil institucional em que a pessoa está atuando agora (nulo = perfil pessoal). */
  activeContext?: { type: string; id: string } | null
  /** Perfis institucionais que a pessoa administra (atuando ou não). */
  orgs?: readonly { type: string; id: string }[] | null
  /** Mensagens entre cidadãos ligadas para esta conta. */
  messagingEnabled?: boolean
}

export interface ProfileViewSubject {
  kind: ProfileKind
  id: string
  verified?: boolean | null
  /** Só para político: situação do mandato. Sem valor, conta como ATIVO. */
  status?: PoliticianMandateStatus | string | null
}

export interface ProfileView {
  /** Quem vê é o dono: o próprio cidadão, ou alguém atuando como esta página. */
  isManager: boolean
  /** A pessoa administra esta página, mas está atuando como outro perfil. */
  showSwitchPrompt: boolean
  showFollow: boolean
  /** Botão de mensagem (cidadão: conversa direta; página: caixa da página). */
  showMessage: boolean
  /** Relatar para este perfil (cidadão não recebe relato). */
  report: { visible: boolean; enabled: boolean; disabledReason: string | null }
  showEdit: boolean
  /** Trocar capa e foto/logo direto no perfil. */
  showImageEdit: boolean
  /** "Reivindicar perfil": só político e entidade ainda não verificados. */
  showClaim: boolean
  /** Atalhos de quem administra: painel de dados, prazos, nova proposta. */
  showOwnerShortcuts: boolean
  /** "Nova proposta" só para político em exercício. */
  showNewProposal: boolean
  tabs: readonly ProfileTab[]
  /** Mandato fora de exercício: perfil mostra o aviso e o Mandatômetro vira registro histórico. */
  mandateEnded: boolean
}

export function isActiveMandate(status: string | null | undefined): boolean {
  return !status || status === 'ATIVO'
}

/** Quem vê este perfil é o dono dele, no contexto em que está atuando agora. */
export function isProfileManager(subject: Pick<ProfileViewSubject, 'kind' | 'id'>, viewer: ProfileViewerContext): boolean {
  if (!viewer.userId) return false
  if (subject.kind === 'users') return viewer.userId === subject.id
  const orgType = PROFILE_ORG_TYPE[subject.kind]
  return viewer.activeContext?.type === orgType && viewer.activeContext.id === subject.id
}

export function profileView(subject: ProfileViewSubject, viewer: ProfileViewerContext): ProfileView {
  const loggedIn = !!viewer.userId
  const isUser = subject.kind === 'users'
  const isManager = isProfileManager(subject, viewer)
  const orgType = subject.kind === 'users' ? null : PROFILE_ORG_TYPE[subject.kind]
  const managesPage = !!orgType && !!viewer.orgs?.some((org) => org.type === orgType && org.id === subject.id)
  const activeMandate = subject.kind !== 'politicians' || isActiveMandate(subject.status)
  const blockedStatus = activeMandate ? null : (subject.status as Exclude<PoliticianMandateStatus, 'ATIVO'>)

  return {
    isManager,
    showSwitchPrompt: !isManager && managesPage,
    showFollow: !isManager,
    showMessage: loggedIn && !isManager && (!isUser || !!viewer.messagingEnabled),
    report: {
      visible: !isUser,
      enabled: !isUser && activeMandate,
      disabledReason: blockedStatus ? (REPORT_BLOCKED_REASON[blockedStatus] ?? REPORT_BLOCKED_REASON.ENCERRADO) : null,
    },
    showEdit: isManager,
    showImageEdit: isManager,
    showClaim: (subject.kind === 'politicians' || subject.kind === 'entities') && loggedIn && !isManager && !subject.verified,
    showOwnerShortcuts: isManager && !isUser,
    showNewProposal: isManager && subject.kind === 'politicians' && activeMandate,
    tabs: PROFILE_TABS[subject.kind],
    mandateEnded: subject.kind === 'politicians' && !activeMandate,
  }
}

// ── Prestação de contas no perfil (mesmos números e textos no web e no celular) ──

export type ProfileTone = 'positive' | 'warning' | 'action' | 'info' | 'muted'

/** Cor de uma taxa: quanto maior melhor (resposta, resolução) ou quanto menor melhor (contestação). */
export function rateTone(value: number, direction: 'higherIsBetter' | 'lowerIsBetter' = 'higherIsBetter'): ProfileTone {
  if (direction === 'lowerIsBetter') return value <= 10 ? 'positive' : value <= 30 ? 'warning' : 'action'
  return value >= 70 ? 'positive' : value >= 40 ? 'warning' : 'action'
}

/** Quanto do mandato já passou, de 0 a 100. */
export function mandateProgress(termStart: string, termEnd: string, now: number = Date.now()): number {
  const start = new Date(termStart).getTime()
  const end = new Date(termEnd).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0
  if (now <= start) return 0
  if (now >= end) return 100
  return Math.round(((now - start) / (end - start)) * 100)
}

/** Data como aparece no perfil: "jan. de 2024". */
export function formatProfileMonth(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
}

export const REPORT_STATUS_FILTERS = [
  { label: 'Todos', value: '' },
  { label: 'Abertos', value: 'OPEN' },
  { label: 'Em andamento', value: 'IN_PROGRESS' },
  { label: 'Resolvidos', value: 'RESOLVED' },
] as const

export const REPORT_PERIOD_FILTERS = [
  { label: 'Todos', days: 0 },
  { label: '30 dias', days: 30 },
  { label: '3 meses', days: 90 },
  { label: '6 meses', days: 180 },
  { label: '1 ano', days: 365 },
] as const

/**
 * Início do período para o filtro de relatos (`from` da API); 0 = sem filtro.
 * Arredonda para o começo do dia (UTC): assim o valor não muda a cada desenho da tela e a
 * consulta não é refeita sem parar (o `from` faz parte da chave do cache).
 */
export function periodToFrom(days: number, now: number = Date.now()): string | undefined {
  if (!days) return undefined
  const start = new Date(now - days * 86_400_000)
  start.setUTCHours(0, 0, 0, 0)
  return start.toISOString()
}

export const PROPOSTA_STATUS_FILTERS = [
  { label: 'Todas', value: '' },
  { label: 'Rascunhos', value: 'DRAFT' },
  { label: 'Apresentadas', value: 'PRESENTED' },
  { label: 'Em votação', value: 'IN_VOTE' },
  { label: 'Aprovadas', value: 'APPROVED' },
] as const

export const PUBLIC_ANALYTICS_PERIODS = [
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: '90d', label: 'Últimos 90 dias' },
  { value: '365d', label: 'Últimos 12 meses' },
] as const

export interface MandatometerCounts {
  total: number
  resolved: number
  inProgress: number
  open: number
  disputed: number
}

/** Os cinco números do Mandatômetro, na ordem e com as cores do web. `pct` = barra de proporção. */
export function mandatometerTiles(m: MandatometerCounts | null | undefined): { key: string; label: string; value: number; tone: ProfileTone; pct?: number }[] {
  const total = m?.total ?? 0
  const share = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
  return [
    { key: 'total', label: 'Total', value: total, tone: 'muted' },
    { key: 'resolved', label: 'Resolvidos', value: m?.resolved ?? 0, tone: 'positive' },
    { key: 'inProgress', label: 'Em andamento', value: m?.inProgress ?? 0, tone: 'info' },
    { key: 'open', label: 'Sem resposta', value: m?.open ?? 0, tone: 'action', pct: share(m?.open ?? 0) },
    { key: 'disputed', label: 'Contestados', value: m?.disputed ?? 0, tone: 'warning', pct: share(m?.disputed ?? 0) },
  ]
}

export interface CommitmentCounts {
  total: number
  fulfilled: number
  inProgress: number
  overdue: number
  withdrawn: number
  abandoned: number
}

export function commitmentTiles(c: CommitmentCounts): { key: string; label: string; value: number; tone: ProfileTone }[] {
  return [
    { key: 'total', label: 'Avocados', value: c.total, tone: 'muted' },
    { key: 'fulfilled', label: 'Cumpridos (resolvidos)', value: c.fulfilled, tone: 'positive' },
    { key: 'inProgress', label: 'Em acompanhamento', value: c.inProgress, tone: 'info' },
    { key: 'overdue', label: 'Com prazo vencido', value: c.overdue, tone: 'warning' },
    { key: 'gaveUp', label: 'Desistiu ou deixou sem solução', value: c.withdrawn + c.abandoned, tone: 'action' },
  ]
}

/** Frases sobre a qualidade das resoluções do político (só as que têm base para aparecer). */
export function commitmentFacts(
  m: { resolved: number; disputesUpheld?: number; commitments?: CommitmentCounts | null },
  metrics: { commitmentRate?: number; confirmedRate?: number; disputesUpheldRate?: number } | null | undefined,
): string[] {
  if (!metrics) return []
  const facts: string[] = []
  const c = m.commitments
  if (c && typeof metrics.commitmentRate === 'number' && c.total - c.inProgress > 0) {
    facts.push(`${metrics.commitmentRate}% dos compromissos já encerrados foram cumpridos.`)
  }
  if (typeof metrics.confirmedRate === 'number' && m.resolved > 0) {
    facts.push(`Em ${metrics.confirmedRate}% dos relatos resolvidos, quem fez o relato confirmou a solução.`)
  }
  if (typeof metrics.disputesUpheldRate === 'number' && (m.disputesUpheld ?? 0) > 0) {
    facts.push(`${metrics.disputesUpheldRate}% das contestações foram aceitas pela moderação (o relato voltou a andar).`)
  }
  return facts
}

export const MANDATOMETER_COPY = {
  title: 'Mandatômetro',
  subtitle: (name: string) => `Como ${name} tem respondido aos relatos dos cidadãos.`,
  rates: { response: 'Respondidos', resolution: 'Resolvidos', contestation: 'Contestados' },
  commitmentsTitle: 'Compromissos assumidos',
  commitmentsSubtitle:
    'Relatos que este político avocou: assumiu em público o compromisso de acompanhar até a solução, mesmo quando o problema era de outro órgão.',
  progressActive: 'Progresso do mandato',
  progressEnded: 'Período do mandato',
  progressDone: (pct: number) => `${pct}% cumprido`,
  ended: 'Encerrado',
  endedBanner: (termEnd: string) =>
    `Mandato encerrado em ${formatProfileMonth(termEnd)}. Os dados do Mandatômetro abaixo refletem o registro histórico do período de exercício.`,
  awayBanner: 'Político afastado do exercício do mandato.',
  term: (termStart: string, termEnd: string) => `Mandato: ${formatProfileMonth(termStart)} → ${formatProfileMonth(termEnd)}`,
  statusTag: { ENCERRADO: 'Mandato Encerrado', AFASTADO: 'Afastado' } as Record<string, string>,
  partyTitle: 'Partido',
  partyNumber: (n: number) => `Número eleitoral: ${n}`,
  volumeTitle: 'Volume mensal',
  topCategoriesTitle: 'Mais reclamados',
  emptyReports: 'Nenhum relato direcionado a este político ainda.',
  emptyPropostas: 'Nenhuma proposta publicada ainda.',
  emptyPropostasFiltered: 'Nenhuma proposta com este status.',
  emptyDebates: 'Nenhum debate registrado ainda.',
} as const

export const TRANSPARENCY_COPY = {
  title: 'Indicadores públicos de atendimento',
  loading: 'Carregando indicadores públicos de transparência...',
  suppressed: (min: number) => `Poucos relatos para mostrar com segurança neste recorte (mínimo de ${min} relatos por k-anonimato).`,
  volume: 'Volume',
  resolution: 'Resolução',
  firstResponse: '1ª resposta (p50)',
  responseRate: 'Taxa de resposta',
  sample: (size: number | null, version: string) => `Amostra: ${size ?? '<10'} · Definição ${version}`,
} as const

// ── Entidade e empresa: desempenho, Votz Score, prazos e unidades ────────────

/** Filtros de situação dos relatos recebidos por entidade e empresa (incluem Contestados, como no web). */
export const ORG_REPORT_STATUS_FILTERS = [
  ...REPORT_STATUS_FILTERS,
  { label: 'Contestados', value: 'DISPUTED' },
] as const

/** Filtros da lista de relatos de cada tipo de perfil. */
export function reportFilters(kind: ProfileKind): { status: readonly { label: string; value: string }[]; period: boolean } {
  if (kind === 'politicians') return { status: REPORT_STATUS_FILTERS, period: true }
  if (kind === 'entities') return { status: ORG_REPORT_STATUS_FILTERS, period: true }
  if (kind === 'companies') return { status: ORG_REPORT_STATUS_FILTERS, period: true }
  return { status: [], period: false }
}

export const ENTITY_TYPE_LABELS: Record<string, string> = {
  CITY_HALL: 'Prefeitura',
  HOSPITAL: 'Hospital',
  CONCESSIONAIRE: 'Concessionária',
  AUTARCHY: 'Autarquia',
  SECRETARIAT: 'Secretaria',
  OTHER: 'Órgão público',
}

export const COMPANY_SECTOR_LABELS: Record<string, string> = {
  TELECOM: 'Telecom',
  SUPPLEMENTAL_HEALTH: 'Saúde Suplementar',
  FINANCIAL: 'Financeiro',
  ENERGY: 'Energia',
  TRANSPORTATION: 'Transporte',
  RETAIL: 'Varejo',
  FOOD: 'Alimentação',
  CONDOMINIUM: 'Condomínio',
  OTHER: 'Outro',
}

export const COMPANY_SIZE_LABELS: Record<string, string> = {
  MEI: 'MEI',
  SMALL: 'Pequena',
  MEDIUM: 'Média',
  LARGE: 'Grande',
}

/** CNPJ com pontuação (00.000.000/0000-00); devolve null quando não há CNPJ. */
export function formatCnpj(cnpj: string | null | undefined): string | null {
  if (!cnpj) return null
  const digits = cnpj.replace(/\D/g, '')
  return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
}

export interface OrgReportStats {
  total: number
  resolved: number
  byStatus?: Record<string, number>
}

/** Quadro "Desempenho" de entidade e empresa: total, em aberto, em andamento e resolvidos (com %). */
export function orgPerformanceTiles(stats: OrgReportStats | null | undefined): { key: string; label: string; value: number; tone: ProfileTone; pct?: number }[] {
  const total = stats?.total ?? 0
  const open = stats?.byStatus?.OPEN ?? 0
  const inProgress = stats?.byStatus?.IN_PROGRESS ?? 0
  const resolved = stats?.resolved ?? 0
  const share = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
  return [
    { key: 'total', label: 'Total de relatos', value: total, tone: 'muted' },
    { key: 'open', label: 'Em aberto', value: open, tone: 'action', pct: share(open) },
    { key: 'inProgress', label: 'Em andamento', value: inProgress, tone: 'info', pct: share(inProgress) },
    { key: 'resolved', label: `Resolvidos (${share(resolved)}%)`, value: resolved, tone: 'positive', pct: share(resolved) },
  ]
}

/** Cor do Votz Score: 70 ou mais é bom, de 40 a 69 é regular, abaixo de 40 é ruim. */
export function votzScoreTone(score: number): ProfileTone {
  return score >= 70 ? 'positive' : score >= 40 ? 'warning' : 'action'
}

/** Frase que explica o Votz Score ao cidadão. */
export function votzScoreText(kind: 'entities' | 'companies', score: number): string {
  if (kind === 'companies') {
    return score >= 70
      ? 'Excelente desempenho no atendimento de reclamações.'
      : score >= 40
        ? 'Desempenho regular. Há espaço para melhorar.'
        : 'Muitas reclamações sem resposta adequada.'
  }
  return score >= 70
    ? 'Desempenho excelente na resolução de relatos.'
    : score >= 40
      ? 'Desempenho regular. Há espaço para melhorar.'
      : 'Desempenho abaixo do esperado. Muitos relatos sem resposta.'
}

/** Prazos de resposta por categoria (entidade), na ordem em que a entidade configurou. */
export function slaRows(slaHours: Record<string, number> | null | undefined): { category: string; label: string; hours: number }[] {
  if (!slaHours) return []
  return Object.entries(slaHours).map(([category, hours]) => ({
    category,
    label: category === 'OTHER' ? 'Outros' : getCategoryLabel(category),
    hours,
  }))
}

/** Pressão do relato: barra de 0 a 200 pontos, vermelha a partir de 120 e amarela a partir de 60. */
export const PRESSURE_MAX = 200
export function pressureTone(score: number): ProfileTone {
  return score >= 120 ? 'action' : score >= 60 ? 'warning' : 'muted'
}
export function pressurePct(score: number): number {
  return Math.min(Math.max((score / PRESSURE_MAX) * 100, 0), 100)
}

export const ORG_PROFILE_COPY = {
  performanceTitle: 'Desempenho',
  performanceSubtitle: (name: string) => `Como ${name} tem respondido aos relatos dos cidadãos.`,
  scoreTitle: 'Votz Score',
  volumeTitle: 'Volume mensal',
  topCategoriesTitle: 'Mais reclamados',
  entitySlaTitle: 'Prazo de resposta',
  companySlaTitle: 'SLA de resposta',
  companySlaMax: (hours: number) => `Prazo máximo: ${hours}h`,
  branchesTitle: 'Unidades',
  verifiedFemale: '✓ Verificada',
  pressure: 'Pressão',
  pressurePoints: (score: number) => `${Math.round(score)} pts`,
  emptyReports: (kind: ProfileKind, filtered: boolean) =>
    filtered
      ? 'Nenhum relato com este status.'
      : kind === 'entities'
        ? 'Nenhum relato direcionado a esta entidade ainda.'
        : kind === 'companies'
          ? 'Nenhum relato direcionado a esta empresa ainda.'
          : kind === 'politicians'
            ? 'Nenhum relato direcionado a este político ainda.'
            : 'Nenhum relato por aqui',
} as const

/** Textos de carregamento e erro das telas de perfil (os mesmos do celular). */
export const PROFILE_LOAD_COPY = {
  openFailed: 'Não foi possível abrir',
  listFailed: 'Não foi possível carregar',
  retry: 'Tentar novamente',
  notFound: { politicians: 'Político não encontrado.', entities: 'Entidade não encontrada.', companies: 'Empresa não encontrada.', users: 'Usuário não encontrado.' } as Record<ProfileKind, string>,
  emptyPosts: 'Nenhuma publicação ainda',
} as const
