/**
 * Configurações da conta do cidadão (segurança, notificações, endereço), iguais no web e no celular.
 * Os textos ficam aqui para as duas plataformas dizerem a mesma coisa, do mesmo jeito.
 */
import type { UserAccountPreferencesView } from './user'

// ── Notificações e privacidade cívica ────────────────────────────────────────

export type AccountPreferenceToggle = {
  [K in keyof UserAccountPreferencesView]: UserAccountPreferencesView[K] extends boolean ? K : never
}[keyof UserAccountPreferencesView]

export interface AccountPreferenceOption {
  key: AccountPreferenceToggle
  title: string
  hint: string
}

export const NOTIFICATION_CHANNEL_OPTIONS: readonly AccountPreferenceOption[] = [
  { key: 'inAppEnabled', title: 'Notificações no app', hint: 'Avisos no sino dentro do Votz.' },
  { key: 'emailEnabled', title: 'Notificações por e-mail', hint: 'Alertas importantes enviados para o seu e-mail.' },
  { key: 'pushEnabled', title: 'Notificações push no celular', hint: 'Alertas no aparelho quando o app estiver instalado.' },
]

export const NOTIFICATION_EVENT_OPTIONS: readonly AccountPreferenceOption[] = [
  { key: 'reportUpdates', title: 'Atualizações nos seus relatos', hint: 'Mudanças de status, avocação ou contestação.' },
  { key: 'officialResponses', title: 'Respostas oficiais', hint: 'Quando uma entidade, político ou empresa responder.' },
  { key: 'reportComments', title: 'Comentários e apoios', hint: 'Interações da comunidade nos seus relatos.' },
  { key: 'localSurges', title: 'Surtos na sua cidade', hint: 'Problemas em escala detectados na sua região.' },
  { key: 'officialSurveys', title: 'Novas Pesquisas Votz', hint: 'Convites para pesquisas oficiais da sua região.' },
  { key: 'mentions', title: 'Menções (@você)', hint: 'Quando alguém mencionar seu perfil.' },
  { key: 'weeklyDigest', title: 'Resumo semanal', hint: 'Um compilado por e-mail das novidades da sua cidade.' },
]

export const CIVIC_PRIVACY_OPTIONS: readonly AccountPreferenceOption[] = [
  { key: 'defaultAnonymousReports', title: 'Sugerir relato anônimo por padrão', hint: 'Ao abrir um novo relato, marcar a opção anônima automaticamente.' },
  { key: 'publicActivityVisible', title: 'Mostrar atividades no perfil público', hint: 'Exibir seus relatos públicos e interações para visitantes.' },
  { key: 'acceptPressContact', title: 'Aceitar pedidos de contato da imprensa', hint: 'Permite que jornalistas verificados peçam para conversar sobre seus relatos.' },
]

export const NOTIFICATION_SETTINGS_COPY = {
  title: 'Notificações e privacidade',
  loading: 'Carregando preferências…',
  channelsTitle: 'Canais de notificação',
  channelsDesc: 'Escolha onde deseja receber avisos do Votz.',
  eventsTitle: 'Tipos de alerta e horário de silêncio',
  eventsDesc: 'Defina o que importa para você e evite notificações de madrugada.',
  quietLabel: 'Não perturbe:',
  quietTitle: 'Não perturbe',
  quietOff: 'Desligado',
  quietFrom: (hour: number) => `Das ${String(hour).padStart(2, '0')}h`,
  quietUntil: (hour: number) => `até ${String(hour).padStart(2, '0')}h`,
  civicTitle: 'Privacidade cívica',
  civicDesc: 'Preferências padrão de exposição e contato para a sua conta cidadã.',
} as const

/** Fim padrão do "não perturbe" quando a pessoa liga só o início (7h da manhã). */
export const QUIET_HOURS_DEFAULT_END = 7

/** O que mandar para a API ao escolher o início do "não perturbe" (null desliga). */
export function quietHoursPatch(start: number | null, currentEnd: number | null): Pick<UserAccountPreferencesView, 'quietHoursStart' | 'quietHoursEnd'> {
  return start === null
    ? { quietHoursStart: null, quietHoursEnd: null }
    : { quietHoursStart: start, quietHoursEnd: currentEnd ?? QUIET_HOURS_DEFAULT_END }
}

// ── Segurança: senha, autenticador e sessões ─────────────────────────────────

export const PASSWORD_MIN_LENGTH = 8

/** Confere a senha nova antes de enviar. Devolve o problema em português simples, ou null. */
export function newPasswordError(newPassword: string, confirmPassword: string): string | null {
  if (newPassword.length < PASSWORD_MIN_LENGTH) return `A nova senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`
  if (newPassword !== confirmPassword) return 'A confirmação de senha não confere.'
  return null
}

export const ACCOUNT_SECURITY_COPY = {
  title: 'Segurança da conta',
  password: {
    titleChange: 'Alterar senha',
    titleSet: 'Definir senha',
    descChange: 'Use uma senha forte (mínimo 8 caracteres, com letras e números).',
    descSet: 'Sua conta entrou via Google. Você pode definir uma senha para também acessar com e-mail.',
    current: 'Senha atual',
    next: 'Nova senha',
    confirm: 'Confirmar nova senha',
    submitChange: 'Atualizar senha',
    submitSet: 'Definir senha',
    saving: 'Salvando…',
    doneChange: 'Senha alterada com sucesso.',
    doneSet: 'Senha definida com sucesso.',
    failed: 'Erro ao alterar senha.',
  },
  mfa: {
    title: 'Autenticação em dois fatores',
    desc: 'O autenticador protege sua conta e é obrigatório para acessar perfis institucionais (político, entidade, empresa).',
    on: 'Ativo',
    off: 'Inativo',
    setupTitle: 'Ativar autenticador',
    setupHint: 'Use Google Authenticator, Authy ou qualquer app TOTP compatível.',
    setupAction: 'Configurar',
    setupFailed: 'Erro ao iniciar configuração. MFA pode já estar ativo.',
    keyTitle: 'Adicione a chave no app autenticador',
    keyHint: 'Toque em "Abrir no autenticador" ou copie a chave e cole no app. Depois digite o código de 6 dígitos que ele mostrar.',
    openApp: 'Abrir no autenticador',
    copyKey: 'Copiar chave',
    copied: 'Chave copiada.',
    copyCodes: 'Copiar códigos',
    codeLabel: 'Código de 6 dígitos',
    enableAction: 'Ativar MFA',
    enableFailed: 'Código inválido. Tente novamente.',
    backupTitle: 'Guarde seus códigos de backup',
    backupHint: 'Estes 8 códigos servem de emergência se você perder o acesso ao autenticador. Cada código pode ser usado uma única vez. Eles também foram enviados por e-mail.',
    backupDone: 'Entendi, já guardei',
    resetTitle: 'Trocar dispositivo',
    resetHint: 'Trocou de celular ou perdeu o app autenticador? Vincule um novo dispositivo usando seu código atual ou um código de backup.',
    resetCodeHint: 'Para vincular um novo dispositivo, confirme sua identidade com o código TOTP atual ou um código de backup.',
    resetFailed: 'Código inválido. Use TOTP ou um código de backup.',
    regenTitle: 'Regenerar códigos de backup',
    regenHint: 'Gera 8 novos códigos de emergência e invalida os anteriores. Requer o código TOTP atual.',
    regenAction: 'Regenerar',
    regenFailed: 'Código TOTP inválido.',
    disableTitle: 'Desativar autenticador',
    disableHint: 'Você não poderá mais acessar perfis institucionais sem reativar. Aceita código TOTP ou de backup.',
    disableAction: 'Desativar',
    disableFailed: 'Código inválido ou expirado.',
    codeOrBackup: '000000 ou código de backup',
    confirm: 'Confirmar',
    cancel: 'Cancelar',
  },
  sessions: {
    title: 'Sessões ativas',
    desc: 'Dispositivos e navegadores conectados à sua conta no momento.',
    loading: 'Carregando sessões…',
    empty: 'Nenhuma sessão ativa encontrada.',
    current: 'Este dispositivo (sessão atual)',
    other: (familyId: string) => `Sessão ${familyId.slice(0, 8)}`,
    dates: (createdAt: string, expiresAt: string) =>
      `Iniciada em ${new Date(createdAt).toLocaleString('pt-BR')} · expira em ${new Date(expiresAt).toLocaleDateString('pt-BR')}`,
    revoke: 'Encerrar',
    revokeOthers: 'Sair de outros dispositivos',
    revoking: 'Encerrando…',
  },
} as const

// ── Endereço pelo CEP ────────────────────────────────────────────────────────

export interface CepAddress {
  zipCode: string
  street: string
  neighborhood: string
  city: string
  state: string
  latitude?: number
  longitude?: number
}

/** Só os dígitos do CEP, no máximo 8. */
export function cepDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 8)
}

/** CEP com hífen (00000-000) enquanto a pessoa digita. */
export function maskCep(value: string): string {
  const digits = cepDigits(value)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}

/** Endereço público de consulta de CEP (BrasilAPI), o mesmo no web e no celular. */
export function cepLookupUrl(digits: string): string {
  return `https://brasilapi.com.br/api/cep/v2/${cepDigits(digits)}`
}

/** Converte a resposta da BrasilAPI no endereço que a API do Votz recebe. */
export function parseCepResponse(digits: string, data: unknown): CepAddress {
  const d = (data ?? {}) as {
    street?: string; neighborhood?: string; city?: string; state?: string
    location?: { coordinates?: { latitude?: string | number; longitude?: string | number } }
  }
  const lat = d.location?.coordinates?.latitude
  const lng = d.location?.coordinates?.longitude
  return {
    zipCode: cepDigits(digits),
    street: d.street ?? '',
    neighborhood: d.neighborhood ?? '',
    city: d.city ?? '',
    state: d.state ?? '',
    ...(lat ? { latitude: Number(lat) } : {}),
    ...(lng ? { longitude: Number(lng) } : {}),
  }
}

export const ADDRESS_COPY = {
  phone: 'Telefone',
  phonePlaceholder: '(11) 99999-9999',
  locationTitle: 'Localização',
  cep: 'CEP',
  cepLoading: 'Buscando endereço…',
  cepNotFound: 'CEP não encontrado. Confira os números.',
  street: 'Rua',
  neighborhood: 'Bairro',
  number: 'Número',
  complement: 'Complemento',
  cityState: (city: string, state: string) => `${city} — ${state}`,
} as const
