import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { Redirect } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ACCOUNT_SECURITY_COPY as COPY, newPasswordError, type ActiveSessionView } from '@votz/shared-types'
import { Button, ErrorText, Field, State } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { ApiError, api, errorMessage, getRefreshToken, json } from '../lib/api'
import { copyText } from '../lib/clipboard'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'

type MfaSetup = { secret: string; otpauthUrl: string; qrCode: string }
type MfaStep =
  | { kind: 'idle' }
  | { kind: 'setup'; data: MfaSetup }
  | { kind: 'backup'; codes: string[] }
  | { kind: 'reset' | 'regen' | 'disable' }

const ME_KEY = ['users', 'me', 'private']
const SESSIONS_KEY = ['auth', 'sessions', 'mobile']

/** Mensagem da API, ou o texto do site quando ela não disser nada útil. */
function failure(error: unknown, fallback: string) {
  return error instanceof ApiError && error.message ? error.message : fallback
}

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  const { colors, theme } = useAppTheme()
  return <View style={{ gap: 10, paddingVertical: 16, borderTopWidth: 1, borderColor: colors.border }}>
    <Text accessibilityRole="header" style={{ fontFamily: theme.fonts.heading, fontSize: 17, color: colors.primary }}>{title}</Text>
    {!!desc && <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{desc}</Text>}
    {children}
  </View>
}

function Row({ title, hint, action, onPress, danger, disabled }: { title: string; hint: string; action: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  const { colors, theme } = useAppTheme()
  return <View style={{ gap: 6, paddingVertical: 8 }}>
    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 15, color: danger ? colors.action : colors.text }}>{title}</Text>
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{hint}</Text>
    <Button secondary title={action} disabled={disabled} onPress={onPress} />
  </View>
}

/** Autenticador (2FA): ativar, trocar de aparelho, novos códigos de backup e desativar. Mesmas regras e textos do site. */
function MfaCard({ enabled, onChanged }: { enabled: boolean; onChanged: () => void }) {
  const { colors, theme } = useAppTheme()
  const [step, setStep] = useState<MfaStep>({ kind: 'idle' })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const reset = () => { setStep({ kind: 'idle' }); setCode(''); setError('') }

  const setup = useMutation({
    mutationFn: () => api<MfaSetup>('/auth/mfa/setup', json({})),
    onSuccess: (data) => { setStep({ kind: 'setup', data }); setCode(''); setError('') },
    onError: (e) => setError(failure(e, COPY.mfa.setupFailed)),
  })
  const enable = useMutation({
    mutationFn: () => api<{ backupCodes: string[] }>('/auth/mfa/enable', json({ code })),
    onSuccess: (data) => { setStep({ kind: 'backup', codes: data.backupCodes }); setCode(''); setError(''); onChanged() },
    onError: (e) => setError(failure(e, COPY.mfa.enableFailed)),
  })
  const resetDevice = useMutation({
    mutationFn: () => api<MfaSetup>('/auth/mfa/reset-device', json({ code })),
    onSuccess: (data) => { setStep({ kind: 'setup', data }); setCode(''); setError(''); onChanged() },
    onError: (e) => setError(failure(e, COPY.mfa.resetFailed)),
  })
  const regen = useMutation({
    mutationFn: () => api<{ backupCodes: string[] }>('/auth/mfa/backup-codes/regenerate', json({ code })),
    onSuccess: (data) => { setStep({ kind: 'backup', codes: data.backupCodes }); setCode(''); setError('') },
    onError: (e) => setError(failure(e, COPY.mfa.regenFailed)),
  })
  const disable = useMutation({
    mutationFn: () => api('/auth/mfa/disable', json({ code })),
    onSuccess: () => { reset(); onChanged() },
    onError: (e) => setError(failure(e, COPY.mfa.disableFailed)),
  })
  const busy = setup.isPending || enable.isPending || resetDevice.isPending || regen.isPending || disable.isPending

  const codeField = (placeholder: string, max: number) => <Field label={COPY.mfa.codeLabel} value={code} onChangeText={(v) => setCode(max === 6 ? v.replace(/\D/g, '') : v.trim())} placeholder={placeholder} keyboardType={max === 6 ? 'number-pad' : 'default'} autoCapitalize="characters" maxLength={max} autoComplete="one-time-code" />

  return <Card title={COPY.mfa.title} desc={COPY.mfa.desc}>
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border }}>
      <Text style={{ fontFamily: theme.fonts.medium, fontSize: 12, color: enabled ? colors.positive : colors.muted }}>{enabled ? COPY.mfa.on : COPY.mfa.off}</Text>
    </View>

    {step.kind === 'idle' && (!enabled
      ? <Row title={COPY.mfa.setupTitle} hint={COPY.mfa.setupHint} action={setup.isPending ? 'Aguarde…' : COPY.mfa.setupAction} disabled={busy} onPress={() => setup.mutate()} />
      : <>
        <Row title={COPY.mfa.resetTitle} hint={COPY.mfa.resetHint} action={COPY.mfa.resetTitle} disabled={busy} onPress={() => { setStep({ kind: 'reset' }); setCode(''); setError('') }} />
        <Row title={COPY.mfa.regenTitle} hint={COPY.mfa.regenHint} action={COPY.mfa.regenAction} disabled={busy} onPress={() => { setStep({ kind: 'regen' }); setCode(''); setError('') }} />
        <Row danger title={COPY.mfa.disableTitle} hint={COPY.mfa.disableHint} action={COPY.mfa.disableAction} disabled={busy} onPress={() => { setStep({ kind: 'disable' }); setCode(''); setError('') }} />
      </>)}

    {step.kind === 'setup' && <View style={{ gap: 10 }}>
      <Text style={{ fontFamily: theme.fonts.medium, fontSize: 15, color: colors.text }}>{COPY.mfa.keyTitle}</Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{COPY.mfa.keyHint}</Text>
      <Text selectable style={{ fontFamily: theme.fonts.body, fontSize: 15, letterSpacing: 1, color: colors.primary, padding: 12, borderRadius: theme.radius.sm, backgroundColor: colors.soft }}>{step.data.secret}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button secondary title={COPY.mfa.openApp} style={{ flex: 1, minWidth: 140 }} onPress={() => { void Linking.openURL(step.data.otpauthUrl).catch(() => setError(COPY.mfa.keyHint)) }} />
        <Button secondary title={COPY.mfa.copyKey} style={{ flex: 1, minWidth: 140 }} onPress={() => { void copyText(step.data.secret).then((done) => setNotice(done ? COPY.mfa.copied : '')) }} />
      </View>
      {!!notice && <Text style={{ color: colors.positive, fontSize: 13 }}>{notice}</Text>}
      {codeField('000000', 6)}
      <ErrorText message={error || undefined} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button secondary title={COPY.mfa.cancel} style={{ flex: 1 }} onPress={reset} />
        <Button title={COPY.mfa.enableAction} style={{ flex: 1 }} loading={enable.isPending} disabled={code.length < 6} onPress={() => enable.mutate()} />
      </View>
    </View>}

    {step.kind === 'backup' && <View style={{ gap: 10 }}>
      <Text style={{ fontFamily: theme.fonts.medium, fontSize: 15, color: colors.text }}>{COPY.mfa.backupTitle}</Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{COPY.mfa.backupHint}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {step.codes.map((c) => <Text key={c} selectable style={{ flexBasis: '45%', flexGrow: 1, textAlign: 'center', fontFamily: theme.fonts.body, fontSize: 15, letterSpacing: 1, color: colors.primary, padding: 10, borderRadius: theme.radius.sm, backgroundColor: colors.soft }}>{c}</Text>)}
      </View>
      <Button secondary title={COPY.mfa.copyCodes} onPress={() => { void copyText(step.codes.join('\n')) }} />
      <Button title={COPY.mfa.backupDone} onPress={reset} />
    </View>}

    {(step.kind === 'reset' || step.kind === 'regen' || step.kind === 'disable') && <View style={{ gap: 10 }}>
      <Text style={{ fontFamily: theme.fonts.medium, fontSize: 15, color: step.kind === 'disable' ? colors.action : colors.text }}>
        {step.kind === 'reset' ? COPY.mfa.resetTitle : step.kind === 'regen' ? COPY.mfa.regenTitle : COPY.mfa.disableTitle}
      </Text>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>
        {step.kind === 'reset' ? COPY.mfa.resetCodeHint : step.kind === 'regen' ? COPY.mfa.regenHint : COPY.mfa.disableHint}
      </Text>
      {step.kind === 'regen' ? codeField('000000', 6) : codeField(COPY.mfa.codeOrBackup, 10)}
      <ErrorText message={error || undefined} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button secondary title={COPY.mfa.cancel} style={{ flex: 1 }} onPress={reset} />
        <Button title={step.kind === 'disable' ? COPY.mfa.disableAction : COPY.mfa.confirm} style={{ flex: 1 }} loading={busy} disabled={code.length < 6}
          onPress={() => (step.kind === 'reset' ? resetDevice : step.kind === 'regen' ? regen : disable).mutate()} />
      </View>
    </View>}

    {step.kind === 'idle' && <ErrorText message={error || undefined} />}
  </Card>
}

function PasswordCard({ hasPassword, onChanged }: { hasPassword: boolean; onChanged: () => void }) {
  const { colors } = useAppTheme()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [feedback, setFeedback] = useState<{ msg: string; error?: boolean } | null>(null)
  const change = useMutation({
    mutationFn: () => api('/auth/change-password', json({ ...(hasPassword ? { currentPassword: current } : {}), newPassword: next })),
    onSuccess: () => {
      setFeedback({ msg: hasPassword ? COPY.password.doneChange : COPY.password.doneSet })
      setCurrent(''); setNext(''); setConfirm('')
      onChanged()
    },
    onError: (e) => setFeedback({ msg: failure(e, COPY.password.failed), error: true }),
  })
  function submit() {
    const problem = newPasswordError(next, confirm)
    if (problem) return setFeedback({ msg: problem, error: true })
    setFeedback(null)
    change.mutate()
  }
  return <Card title={hasPassword ? COPY.password.titleChange : COPY.password.titleSet} desc={hasPassword ? COPY.password.descChange : COPY.password.descSet}>
    {hasPassword && <Field label={COPY.password.current} value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" autoCapitalize="none" />}
    <Field label={COPY.password.next} value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" autoCapitalize="none" />
    <Field label={COPY.password.confirm} value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" autoCapitalize="none" />
    {feedback && (feedback.error ? <ErrorText message={feedback.msg} /> : <Text style={{ color: colors.positive, fontSize: 13 }}>{feedback.msg}</Text>)}
    <Button title={change.isPending ? COPY.password.saving : hasPassword ? COPY.password.submitChange : COPY.password.submitSet} loading={change.isPending}
      disabled={(hasPassword && !current) || !next || !confirm} onPress={submit} />
  </Card>
}

/**
 * Sessões: o celular não tem cookie, então manda o próprio token de renovação para a API
 * saber qual é "este dispositivo" (e não encerrar a sessão do próprio aparelho).
 */
function SessionsCard() {
  const { colors, theme } = useAppTheme()
  const client = useQueryClient()
  const sessions = useQuery({
    queryKey: SESSIONS_KEY,
    queryFn: async () => api<ActiveSessionView[]>('/auth/mobile/sessions', json({ refreshToken: (await getRefreshToken()) ?? '' })),
  })
  const refresh = () => client.invalidateQueries({ queryKey: SESSIONS_KEY })
  const revokeOne = useMutation({ mutationFn: (familyId: string) => api(`/auth/sessions/${encodeURIComponent(familyId)}`, { method: 'DELETE' }), onSuccess: refresh })
  const revokeOthers = useMutation({
    mutationFn: async () => api('/auth/mobile/sessions/revoke-others', json({ refreshToken: (await getRefreshToken()) ?? '' })),
    onSuccess: refresh,
  })
  const list = sessions.data ?? []
  return <Card title={COPY.sessions.title} desc={COPY.sessions.desc}>
    {sessions.isPending ? <Text style={{ color: colors.muted, fontSize: 13 }}>{COPY.sessions.loading}</Text>
      : sessions.isError ? <State title="Não foi possível carregar" description={errorMessage(sessions.error)} retry={() => { void sessions.refetch() }} />
        : list.length === 0 ? <Text style={{ color: colors.muted, fontSize: 13 }}>{COPY.sessions.empty}</Text>
          : list.map((s) => <View key={s.familyId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 0.5, borderColor: colors.border }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: theme.fonts.medium, fontSize: 14, color: colors.text }}>{s.current ? COPY.sessions.current : COPY.sessions.other(s.familyId)}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{COPY.sessions.dates(s.createdAt, s.expiresAt)}</Text>
            </View>
            {!s.current && <Button secondary title={COPY.sessions.revoke} disabled={revokeOne.isPending} onPress={() => revokeOne.mutate(s.familyId)} />}
          </View>)}
    {list.length > 1 && <Button secondary title={revokeOthers.isPending ? COPY.sessions.revoking : COPY.sessions.revokeOthers} loading={revokeOthers.isPending} onPress={() => revokeOthers.mutate()} />}
    <ErrorText message={revokeOne.isError ? errorMessage(revokeOne.error) : revokeOthers.isError ? errorMessage(revokeOthers.error) : undefined} />
  </Card>
}

/** "Segurança da conta": senha, autenticador (2FA) e sessões ativas. Mesmos textos e regras do site. */
export default function SecurityScreen() {
  const user = useSession((s) => s.user)
  const client = useQueryClient()
  const me = useQuery({ queryKey: ME_KEY, queryFn: () => api<{ mfaEnabled: boolean; hasPassword: boolean }>('/users/me'), enabled: !!user })
  if (!user) return <Redirect href="/login" />
  const changed = () => {
    void client.invalidateQueries({ queryKey: ME_KEY })
    void me.refetch().then((r) => {
      const current = useSession.getState().user
      if (current && r.data) useSession.setState({ user: { ...current, mfaEnabled: r.data.mfaEnabled, hasPassword: r.data.hasPassword } })
    })
  }
  return <Screen>
    <Toolbar title={COPY.title} back />
    {me.isPending ? <State loading title="Carregando" />
      : me.isError || !me.data ? <State title="Não foi possível carregar" description={errorMessage(me.error)} retry={() => { void me.refetch() }} />
        : <FormScroll>
          <PasswordCard hasPassword={me.data.hasPassword} onChanged={changed} />
          <MfaCard enabled={me.data.mfaEnabled} onChanged={changed} />
          <SessionsCard />
        </FormScroll>}
  </Screen>
}
