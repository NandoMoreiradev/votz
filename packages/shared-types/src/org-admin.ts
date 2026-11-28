// Administração do perfil institucional (político, entidade, empresa), igual no web e no celular:
// imagens do perfil, edição de político e entidade, pedido para reivindicar a página,
// aviso para trocar de perfil e atalhos de quem administra.
import type { ProfileKind, ProfileView } from './profile-view'

// ── Imagens do perfil (capa, foto ou logomarca) ──

export type ProfileImageKind = 'cover' | 'photo'

/** Medidas pedidas a quem envia a imagem. A tela mostra o recorte central, igual ao que o público vê. */
export const PROFILE_IMAGE_SPECS = {
  cover: { width: 1500, height: 500, ratio: 3, maxMb: 5 },
  photo: { width: 400, height: 400, ratio: 1, maxMb: 5 },
} as const

export const PROFILE_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']

const PHOTO_FIELD: Record<ProfileKind, 'avatarUrl' | 'logoUrl'> = {
  users: 'avatarUrl',
  politicians: 'avatarUrl',
  entities: 'logoUrl',
  companies: 'logoUrl',
}
const PHOTO_UPLOAD: Record<ProfileKind, string> = {
  users: '/storage/upload/avatar',
  politicians: '/storage/upload/avatar',
  entities: '/storage/upload/entity-logo',
  companies: '/storage/upload/entity-logo',
}
export const COVER_UPLOAD_PATH = '/storage/upload/cover'

/** Para onde a imagem vai (envio) e em que campo do perfil ela fica salva. */
export function profileImageTarget(kind: ProfileKind, image: ProfileImageKind): { uploadPath: string; field: 'coverUrl' | 'avatarUrl' | 'logoUrl' } {
  return image === 'cover'
    ? { uploadPath: COVER_UPLOAD_PATH, field: 'coverUrl' }
    : { uploadPath: PHOTO_UPLOAD[kind], field: PHOTO_FIELD[kind] }
}

/** Página com logomarca (entidade e empresa) em vez de foto. */
export function usesLogo(kind: ProfileKind): boolean {
  return kind === 'entities' || kind === 'companies'
}

export const PROFILE_IMAGE_COPY = {
  changeCover: 'Alterar capa',
  changePhoto: (kind: ProfileKind) => (usesLogo(kind) ? 'Alterar logomarca' : 'Alterar foto'),
  /** Nome da imagem no título: "Alterar capa", "Alterar foto de perfil", "Alterar logomarca". */
  name: (kind: ProfileKind, image: ProfileImageKind) => (image === 'cover' ? 'capa' : usesLogo(kind) ? 'logomarca' : 'foto de perfil'),
  sizeHint: (image: ProfileImageKind) => {
    const spec = PROFILE_IMAGE_SPECS[image]
    return `Tamanho ideal: ${spec.width} × ${spec.height} px (${image === 'cover' ? 'proporção 3:1, bem larga' : 'quadrada, 1:1'})`
  },
  formatHint: `Formatos: JPG, PNG ou WebP · até ${PROFILE_IMAGE_SPECS.cover.maxMb} MB`,
  cropHint: (image: ProfileImageKind, round: boolean) =>
    image === 'cover'
      ? 'Mostramos o centro da imagem. Deixe o que importa no meio.'
      : round
        ? 'Aparece em círculo. Deixe o rosto ou a marca no centro.'
        : 'Aparece em quadrado com cantos arredondados. Deixe a marca no centro.',
  /** Resumo para o celular, onde o recorte já abre na proporção certa. */
  mobileHint: 'Capa: 1500 × 500 px (bem larga, 3:1). Foto ou logomarca: 400 × 400 px (quadrada). JPG, PNG ou WebP, até 5 MB. O celular abre o recorte para você ajustar.',
  badType: 'Use uma imagem JPG, PNG ou WebP.',
  tooBig: (maxMb: number) => `A imagem passa de ${maxMb} MB. Escolha uma menor.`,
  tooSmall: (image: ProfileImageKind) => `Essa imagem é pequena e pode ficar borrada. O ideal é ${PROFILE_IMAGE_SPECS[image].width} × ${PROFILE_IMAGE_SPECS[image].height} px.`,
  saveFailed: 'Não foi possível salvar agora. Confira a conexão e tente de novo.',
  sending: 'Enviando…',
} as const

/** Erro da imagem escolhida (tipo ou tamanho), ou nulo se pode enviar. */
export function profileImageError(mimeType: string | null | undefined, bytes: number | null | undefined, image: ProfileImageKind): string | null {
  if (!mimeType || !PROFILE_IMAGE_TYPES.includes(mimeType)) return PROFILE_IMAGE_COPY.badType
  const maxMb = PROFILE_IMAGE_SPECS[image].maxMb
  if (typeof bytes === 'number' && bytes > maxMb * 1024 * 1024) return PROFILE_IMAGE_COPY.tooBig(maxMb)
  return null
}

// ── Edição do político ──

export interface PoliticianEditForm {
  name: string
  office: string
  electoralZone: string
  state: string
  city: string
  /** AAAA-MM-DD */
  termStart: string
  termEnd: string
  partyId: string
  website: string
  /** Foto nova já enviada (ainda não salva no perfil). */
  avatarUrl?: string | null
}

export interface PoliticianEditSource {
  name: string
  office: string
  electoralZone: string
  state?: string | null
  city?: string | null
  termStart: string
  termEnd: string
  party: { id: string }
  website?: string | null
  avatarUrl?: string | null
}

/** Campos do formulário a partir do perfil carregado. */
export function politicianEditForm(source: PoliticianEditSource): PoliticianEditForm {
  return {
    name: source.name,
    office: source.office,
    electoralZone: source.electoralZone,
    state: source.state ?? '',
    city: source.city ?? '',
    termStart: source.termStart.slice(0, 10),
    termEnd: source.termEnd.slice(0, 10),
    partyId: source.party.id,
    website: source.website ?? '',
  }
}

/** Só o que mudou, no formato que a API recebe (PATCH /politicians/:id). Vazio quando nada mudou. */
export function politicianEditPayload(source: PoliticianEditSource, form: PoliticianEditForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (form.name.trim() && form.name.trim() !== source.name) payload.name = form.name.trim()
  if (form.office.trim() !== source.office) payload.office = form.office.trim()
  if (form.electoralZone.trim() !== source.electoralZone) payload.electoralZone = form.electoralZone.trim()
  if (form.state.trim().toUpperCase() !== (source.state ?? '')) payload.state = form.state.trim().toUpperCase()
  if (form.city.trim() !== (source.city ?? '')) payload.city = form.city.trim() || undefined
  if (form.termStart && form.termStart !== source.termStart.slice(0, 10)) payload.termStart = form.termStart
  if (form.termEnd && form.termEnd !== source.termEnd.slice(0, 10)) payload.termEnd = form.termEnd
  if (form.partyId && form.partyId !== source.party.id) payload.partyId = form.partyId
  if (form.website.trim() !== (source.website ?? '')) payload.website = form.website.trim() || undefined
  if (form.avatarUrl) payload.avatarUrl = form.avatarUrl
  return payload
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
function validIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** Problema no formulário do político, ou nulo se pode salvar. */
export function politicianEditError(form: PoliticianEditForm): string | null {
  if (form.name.trim().length < 2) return 'Escreva o nome completo.'
  if (form.state.trim() && !/^[A-Za-z]{2}$/.test(form.state.trim())) return 'O estado é a sigla de 2 letras (ex.: SE).'
  if (form.termStart && !validIsoDate(form.termStart)) return 'Início do mandato: use o formato AAAA-MM-DD.'
  if (form.termEnd && !validIsoDate(form.termEnd)) return 'Fim do mandato: use o formato AAAA-MM-DD.'
  if (form.termStart && form.termEnd && form.termEnd <= form.termStart) return 'O fim do mandato precisa ser depois do início.'
  return null
}

export const POLITICIAN_EDIT_COPY = {
  title: 'Editar perfil',
  name: 'Nome completo',
  office: 'Cargo',
  electoralZone: 'Zona eleitoral',
  party: 'Partido',
  partySearch: 'Buscar partido...',
  partyOption: (abbreviation: string, number: number) => `${abbreviation} · Nº ${number}`,
  termStart: 'Início do mandato',
  termEnd: 'Fim do mandato',
  datePlaceholder: 'AAAA-MM-DD',
  city: 'Cidade',
  state: 'Estado (UF)',
  website: 'Site ou perfil oficial',
  photoSent: 'Foto enviada.',
  photoFailed: 'Falha ao enviar foto. Tente novamente.',
  save: 'Salvar alterações',
  saving: 'Salvando...',
  saveFailed: 'Erro ao salvar. Verifique os campos e tente novamente.',
  notFound: 'Político não encontrado.',
  forbidden: 'Você não tem permissão para editar este perfil.',
  forbiddenHint: 'Para editar, atue como este político em "Atuar como".',
} as const

// ── Edição da entidade ──

/** Tipos de entidade na edição (o hospital inclui UBS, como no cadastro). */
export const ENTITY_TYPE_EDIT_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'CITY_HALL', label: 'Prefeitura' },
  { value: 'HOSPITAL', label: 'Hospital / UBS' },
  { value: 'CONCESSIONAIRE', label: 'Concessionária' },
  { value: 'AUTARCHY', label: 'Autarquia' },
  { value: 'SECRETARIAT', label: 'Secretaria' },
  { value: 'OTHER', label: 'Órgão público' },
]

/** Categorias com prazo de resposta próprio na entidade. */
export const ENTITY_SLA_CATEGORIES: readonly { key: string; label: string }[] = [
  { key: 'HEALTH', label: 'Saúde' },
  { key: 'MOBILITY', label: 'Mobilidade' },
  { key: 'SAFETY', label: 'Segurança' },
  { key: 'EDUCATION', label: 'Educação' },
  { key: 'SANITATION', label: 'Saneamento' },
  { key: 'HOUSING', label: 'Habitação' },
  { key: 'INFRASTRUCTURE', label: 'Infraestrutura' },
  { key: 'OTHER', label: 'Outros' },
]

export const ENTITY_SLA_MAX_HOURS = 8760

export interface EntityEditForm {
  legalName: string
  type: string
  city: string
  state: string
  website: string
  /** Horas digitadas por categoria (texto, como no campo). */
  slaHours: Record<string, string>
  logoUrl?: string | null
}

export interface EntityEditSource {
  legalName: string
  type: string
  city?: string | null
  state?: string | null
  website?: string | null
  slaHours?: Record<string, number> | null
}

export function entityEditForm(source: EntityEditSource): EntityEditForm {
  return {
    legalName: source.legalName,
    type: source.type,
    city: source.city ?? '',
    state: source.state ?? '',
    website: source.website ?? '',
    slaHours: Object.fromEntries(Object.entries(source.slaHours ?? {}).map(([key, hours]) => [key, String(hours)])),
  }
}

/** Prazos válidos (inteiros de 1 a 8760 horas). Campos vazios ou inválidos ficam de fora. */
export function parseSlaHours(slaHours: Record<string, string>): Record<string, number> {
  const parsed: Record<string, number> = {}
  for (const [key, value] of Object.entries(slaHours)) {
    const hours = parseInt(value, 10)
    if (!Number.isNaN(hours) && hours > 0 && hours <= ENTITY_SLA_MAX_HOURS) parsed[key] = hours
  }
  return parsed
}

/** Só o que mudou (PATCH /entities/:id). Os prazos vão sempre que houver algum preenchido, como no web. */
export function entityEditPayload(source: EntityEditSource, form: EntityEditForm): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  if (form.legalName.trim() !== source.legalName) payload.legalName = form.legalName.trim()
  if (form.type !== source.type) payload.type = form.type
  if (form.city.trim() !== (source.city ?? '')) payload.city = form.city.trim() || undefined
  if (form.state.trim().toUpperCase() !== (source.state ?? '')) payload.state = form.state.trim().toUpperCase()
  if (form.website.trim() !== (source.website ?? '')) payload.website = form.website.trim() || undefined
  if (form.logoUrl) payload.logoUrl = form.logoUrl
  const sla = parseSlaHours(form.slaHours)
  if (Object.keys(sla).length > 0) payload.slaHours = sla
  return payload
}

export function entityEditError(form: EntityEditForm): string | null {
  if (form.legalName.trim().length < 2) return 'Escreva a razão social.'
  if (form.state.trim() && !/^[A-Za-z]{2}$/.test(form.state.trim())) return 'O estado é a sigla de 2 letras (ex.: SE).'
  return null
}

export const ENTITY_EDIT_COPY = {
  title: 'Editar perfil',
  legalName: 'Razão social',
  type: 'Tipo',
  city: 'Cidade',
  state: 'Estado (UF)',
  website: 'Site oficial',
  slaTitle: 'Prazo de resposta (horas por categoria)',
  slaPlaceholder: '48',
  logoSent: 'Logo enviada.',
  logoFailed: 'Falha ao enviar logo. Tente novamente.',
  save: 'Salvar alterações',
  saving: 'Salvando...',
  saveFailed: 'Erro ao salvar. Verifique os campos e tente novamente.',
  notFound: 'Entidade não encontrada.',
  forbidden: 'Você não tem permissão para editar este perfil.',
  forbiddenHint: 'Para editar, atue como esta entidade em "Atuar como".',
} as const

// ── Reivindicar perfil (político ou entidade ainda não verificados) ──

export type ClaimKind = 'politicians' | 'entities'

export const CLAIM_DOC_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
export const CLAIM_DOC_MAX_MB = 10
export const CLAIM_DOC_UPLOAD_PATH = '/storage/upload/verification-doc'

export function claimDocError(mimeType: string | null | undefined, bytes: number | null | undefined): string | null {
  if (!mimeType || !CLAIM_DOC_TYPES.includes(mimeType)) return 'Use JPEG, PNG, WebP ou PDF'
  if (typeof bytes === 'number' && bytes > CLAIM_DOC_MAX_MB * 1024 * 1024) return `Arquivo maior que ${CLAIM_DOC_MAX_MB} MB`
  return null
}

/** Corpo do pedido (POST /registration-requests). */
export function claimRequestBody(kind: ClaimKind, id: string, docs: { selfieWithId: string | null; secondDoc: string | null }, note: string) {
  return {
    type: kind === 'politicians' ? 'POLITICIAN' : 'ENTITY',
    claimTargetId: id,
    payload: {
      documents: {
        ...(docs.selfieWithId ? { selfieWithId: docs.selfieWithId } : {}),
        ...(docs.secondDoc ? { secondDoc: docs.secondDoc } : {}),
      },
    },
    note: note.trim() || undefined,
  }
}

export const CLAIM_NOTE_MAX = 500

export const CLAIM_COPY = {
  button: 'Reivindicar perfil',
  title: 'Reivindicar perfil',
  description: (kind: ClaimKind) =>
    `Comprove que você representa ${kind === 'politicians' ? 'este político' : 'esta entidade'} enviando os documentos abaixo. Nossa equipe revisa em até 48 horas. Após aprovação, você terá acesso completo para gerenciar o perfil e responder relatos.`,
  secure: 'Todos os documentos são armazenados com segurança e visíveis apenas pela equipe de moderação do Votz.',
  docsTitle: 'Documentos de verificação',
  selfieLabel: 'Selfie segurando o RG ou CNH',
  selfieHint: 'Foto do rosto + documento aberto ao lado, bem iluminada.',
  secondDocLabel: (kind: ClaimKind) =>
    kind === 'politicians' ? 'Título de Eleitor ou comprovante de mandato' : 'CNPJ na Receita Federal, portaria de nomeação ou credencial oficial',
  secondDocHint: (kind: ClaimKind) =>
    kind === 'politicians' ? 'Frente do título ou comprovante de situação eleitoral.' : 'Documento que comprove sua representação desta entidade.',
  required: 'obrigatório',
  pick: 'Clique ou toque para selecionar',
  replace: 'Substituir',
  sent: 'Arquivo enviado',
  formats: `JPEG, PNG, WebP ou PDF · máx. ${CLAIM_DOC_MAX_MB} MB`,
  uploading: 'Enviando…',
  uploadFailed: 'Erro ao enviar. Tente novamente.',
  noteLabel: 'Contexto adicional',
  noteOptional: '(opcional)',
  notePlaceholder: 'Cargo, vínculo, link para página oficial, etc.',
  submit: 'Enviar solicitação',
  submitting: 'Enviando…',
  submitFailed: 'Erro ao enviar. Tente novamente.',
  success: 'Solicitação enviada! Nossa equipe vai revisar em até 48 horas. Você receberá um e-mail com o resultado.',
  loginNeeded: 'Você precisa estar logado para reivindicar um perfil.',
  login: 'Entrar',
  back: 'Voltar ao perfil',
} as const

// ── Trocar de perfil e atalhos de quem administra ──

const SWITCH_ACTION: Record<Exclude<ProfileKind, 'users'>, string> = {
  politicians: 'responder ou criar propostas',
  entities: 'responder ou gerenciar',
  companies: 'responder ou gerenciar',
}

/** Aviso para quem administra a página mas está atuando como outro perfil. */
export const ORG_SWITCH_COPY = {
  /** O que a pessoa poderá fazer depois de trocar ("responder ou gerenciar"). */
  action: (kind: ProfileKind) => (kind === 'users' ? 'responder' : SWITCH_ACTION[kind]),
  prompt: (kind: ProfileKind, orgName: string) => `Para ${kind === 'users' ? 'responder' : SWITCH_ACTION[kind]} como ${orgName}, troque de perfil.`,
  button: 'Trocar perfil',
} as const

export type OwnerShortcutId = 'new-proposal' | 'entity-sla'

export const OWNER_SHORTCUT_LABELS: Record<OwnerShortcutId, string> = {
  'new-proposal': '+ Nova proposta',
  'entity-sla': 'Prazos SLA e fila',
}

/**
 * Atalhos de quem administra a página, os mesmos no web e no celular. O "Painel de dados" do web
 * fica fora desta lista: ele ainda não existe no celular (decisão D4 do pareamento dos perfis).
 */
export function ownerShortcuts(kind: ProfileKind, view: Pick<ProfileView, 'showOwnerShortcuts' | 'showNewProposal'>): OwnerShortcutId[] {
  if (!view.showOwnerShortcuts) return []
  if (kind === 'politicians') return view.showNewProposal ? ['new-proposal'] : []
  if (kind === 'entities') return ['entity-sla']
  return []
}
