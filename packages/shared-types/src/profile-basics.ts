// Nomes dos botões, números do cidadão e convite: o mesmo texto no web e no celular.
import type { ProfileKind, ProfileTab } from './profile-view'
import { PROFILE_TAB_LABELS } from './profile-view'

/** Nomes dos botões do perfil. Quem muda um nome aqui muda nas duas telas. */
export const PROFILE_ACTION_COPY = {
  follow: 'Seguir',
  following: 'Seguindo',
  report: '+ Criar relato',
  message: 'Mensagem',
  edit: 'Editar perfil',
  invite: 'Convidar pessoas',
} as const

/** Nome da aba. Relatos de cidadão são os públicos; nas páginas institucionais são os recebidos. */
export function profileTabLabel(kind: ProfileKind, tab: ProfileTab): string {
  if (tab === 'reports') return kind === 'users' ? 'Relatos públicos' : 'Relatos recebidos'
  return PROFILE_TAB_LABELS[tab]
}

export interface CitizenStatsInput {
  followersCount?: number | null
  reputation?: number | null
  _count?: { reports?: number | null; votes?: number | null } | null
}

export interface ProfileStat {
  key: 'followers' | 'posts' | 'reports' | 'supports' | 'reputation'
  label: string
  /** Valor já formatado em pt-BR; "—" quando ainda não carregou. */
  value: string
}

function formatStat(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('pt-BR') : '—'
}

/** Números do perfil de cidadão, na mesma ordem e com os mesmos nomes no web e no celular. */
export function citizenStats(profile: CitizenStatsInput, postsTotal: number | null | undefined): ProfileStat[] {
  const followers = profile.followersCount ?? 0
  return [
    { key: 'followers', label: followers === 1 ? 'Seguidor' : 'Seguidores', value: formatStat(followers) },
    { key: 'posts', label: 'Publicações', value: formatStat(postsTotal) },
    { key: 'reports', label: 'Relatos', value: formatStat(profile._count?.reports) },
    { key: 'supports', label: 'Apoios', value: formatStat(profile._count?.votes) },
    { key: 'reputation', label: 'Reputação', value: formatStat(typeof profile.reputation === 'number' ? Math.round(profile.reputation) : null) },
  ]
}

// ── Convidar pessoas ──

/** Endereço do site quando a tela não sabe o próprio (o celular não tem endereço de site). */
export const PUBLIC_SITE_URL = 'https://votz.com.br'

export const INVITE_COPY = {
  title: 'Convidar pessoas para o Votz',
  shareText: 'Estou usando o Votz para registrar problemas da nossa cidade e cobrar soluções de órgãos públicos e políticos. Entre também:',
  shareTitle: 'Convite para o Votz',
  copy: 'Copiar',
  copied: 'Copiado!',
  share: 'Compartilhar',
} as const

/** Link de convite: cadastro com o código de quem convida. */
export function inviteUrl(userId: string | null | undefined, origin: string = PUBLIC_SITE_URL): string {
  const base = origin.replace(/\/+$/, '')
  return userId ? `${base}/cadastro?convite=${encodeURIComponent(userId)}` : `${base}/cadastro`
}

/** Mensagem pronta para mandar (texto, espaço e link). */
export function inviteMessage(url: string): string {
  return `${INVITE_COPY.shareText} ${url}`
}
