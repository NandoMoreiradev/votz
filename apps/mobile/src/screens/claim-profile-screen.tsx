import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useMutation } from '@tanstack/react-query'
import FileCheck from 'lucide-react-native/icons/file-check'
import FileUp from 'lucide-react-native/icons/file-up'
import ShieldCheck from 'lucide-react-native/icons/shield-check'
import { CLAIM_COPY as COPY, CLAIM_NOTE_MAX, ENTITY_TYPE_LABELS, claimRequestBody, type ClaimKind } from '@votz/shared-types'
import { Button, Card, ErrorText, Field, State } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { useDetail } from '../hooks/use-content'
import { useClaimDocUpload } from '../hooks/use-profile-admin'
import { api, errorMessage } from '../lib/api'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'
import type { EntityDetail, PoliticianDetail } from '../lib/profile-types'

type Doc = { key: string; name: string } | null

function DocPicker({ label, hint, required, value, onChange }: { label: string; hint: string; required?: boolean; value: Doc; onChange: (doc: Doc) => void }) {
  const { colors, theme } = useAppTheme()
  const upload = useClaimDocUpload()
  const Icon = value ? FileCheck : FileUp
  return <View style={{ gap: 6 }}>
    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 14, color: colors.text }}>{label}{required && <Text style={{ color: colors.action }}> *</Text>}</Text>
    <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 17 }}>{hint}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}: ${COPY.replace}` : `${label}: ${COPY.pick}`} disabled={upload.isPending}
      onPress={() => upload.mutate(undefined, { onSuccess: (doc) => { if (doc) onChange(doc) } })}
      style={{ minHeight: 64, padding: 12, borderRadius: theme.radius.sm, borderWidth: 1.5, borderStyle: 'dashed', borderColor: upload.isError ? colors.action : value ? colors.positive : colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon size={22} color={value ? colors.positive : colors.muted} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: 14 }} numberOfLines={1}>{upload.isPending ? COPY.uploading : value ? `✓ ${value.name || COPY.sent}` : COPY.pick}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{value ? COPY.replace : COPY.formats}</Text>
      </View>
    </Pressable>
    <ErrorText message={upload.isError ? errorMessage(upload.error) || COPY.uploadFailed : undefined} />
  </View>
}

/** "Reivindicar perfil" de político ou entidade ainda não verificados, como no web (/reivindicar/:tipo/:id). */
export default function ClaimProfileScreen({ kind, id }: { kind: ClaimKind; id: string }) {
  const { colors, theme } = useAppTheme()
  const user = useSession((s) => s.user)
  const profile = useDetail<PoliticianDetail | EntityDetail>(kind, id)
  const [selfie, setSelfie] = useState<Doc>(null)
  const [secondDoc, setSecondDoc] = useState<Doc>(null)
  const [note, setNote] = useState('')
  const submit = useMutation({
    mutationFn: () => api('/registration-requests', { method: 'POST', body: JSON.stringify(claimRequestBody(kind, id, { selfieWithId: selfie?.key ?? null, secondDoc: secondDoc?.key ?? null }, note)) }),
  })

  if (!user) {
    return <Screen><Toolbar title={COPY.title} back /><State title={COPY.loginNeeded} />
      <View style={{ paddingHorizontal: 16 }}><Button title={COPY.login} onPress={() => router.push('/login')} /></View>
    </Screen>
  }
  if (submit.isSuccess) {
    return <Screen><Toolbar title={COPY.title} back />
      <View style={{ padding: 16, gap: 14 }}>
        <Card style={{ borderColor: colors.positive, gap: 6 }}><Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>✓ {COPY.success}</Text></Card>
        <Button secondary title={COPY.back} onPress={() => router.back()} />
      </View>
    </Screen>
  }

  const data = profile.data
  const name = kind === 'politicians' ? (data as PoliticianDetail | undefined)?.name : (data as EntityDetail | undefined)?.legalName
  const politician = kind === 'politicians' ? (data as PoliticianDetail | undefined) : undefined
  const entity = kind === 'entities' ? (data as EntityDetail | undefined) : undefined
  const meta = politician ? [politician.office, politician.party?.abbreviation, politician.state].filter(Boolean).join(' · ')
    : entity ? [ENTITY_TYPE_LABELS[entity.type] ?? entity.type, [entity.city, entity.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ') : ''

  return <Screen>
    <Toolbar title={COPY.title} back />
    <FormScroll>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>{COPY.description(kind)}</Text>
      <Card style={{ gap: 2 }}>
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 17, color: colors.primary }}>{profile.isPending ? '…' : name ?? '—'}</Text>
        {!!meta && <Text style={{ color: colors.muted, fontSize: 13 }}>{meta}</Text>}
      </Card>
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderRadius: theme.radius.sm, backgroundColor: colors.soft }}>
        <ShieldCheck size={18} color={colors.info} />
        <Text style={{ flex: 1, color: colors.text, fontSize: 13, lineHeight: 19 }}>{COPY.secure}</Text>
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary }}>{COPY.docsTitle}</Text>
      <DocPicker label={COPY.selfieLabel} hint={COPY.selfieHint} required value={selfie} onChange={setSelfie} />
      <DocPicker label={COPY.secondDocLabel(kind)} hint={COPY.secondDocHint(kind)} value={secondDoc} onChange={setSecondDoc} />
      <Field label={`${COPY.noteLabel} ${COPY.noteOptional}`} value={note} onChangeText={setNote} placeholder={COPY.notePlaceholder} multiline maxLength={CLAIM_NOTE_MAX} editable={!submit.isPending} />
      <ErrorText message={submit.isError ? errorMessage(submit.error) || COPY.submitFailed : undefined} />
      <Button title={submit.isPending ? COPY.submitting : COPY.submit} loading={submit.isPending} disabled={!selfie} onPress={() => submit.mutate()} />
    </FormScroll>
  </Screen>
}
