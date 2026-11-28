import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useMutation } from '@tanstack/react-query'
import ChevronDown from 'lucide-react-native/icons/chevron-down'
import {
  POLITICIAN_EDIT_COPY as COPY,
  PROFILE_IMAGE_COPY,
  politicianEditError,
  politicianEditForm,
  politicianEditPayload,
  type PoliticianEditForm,
} from '@votz/shared-types'
import { Avatar, Button, ErrorText, Field, State } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { ChoiceSheet } from '../components/choice-sheet'
import { useDetail } from '../hooks/use-content'
import { pickProfileImage, uploadProfileImage, useParties, useUpdateOrgProfile } from '../hooks/use-profile-admin'
import { errorMessage } from '../lib/api'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'
import type { PoliticianDetail } from '../lib/profile-types'

/** "Editar perfil" do político: os mesmos campos e regras do web (/politico/:id/editar). */
export default function PoliticianEditScreen() {
  const { colors, theme } = useAppTheme()
  const activeContext = useSession((s) => s.activeContext)
  const id = activeContext?.type === 'POLITICIAN' ? activeContext.id : ''
  const politician = useDetail<PoliticianDetail>('politicians', id)
  const parties = useParties(!!id)
  const update = useUpdateOrgProfile('politicians', id)
  const [form, setForm] = useState<PoliticianEditForm | null>(null)
  const [partySheet, setPartySheet] = useState(false)
  const loaded = useRef(false)
  useEffect(() => {
    if (!politician.data || loaded.current) return
    loaded.current = true
    setForm(politicianEditForm(politician.data))
  }, [politician.data])
  const photo = useMutation({
    mutationFn: async () => {
      const file = await pickProfileImage('photo')
      if (!file) return null
      return uploadProfileImage('politicians', 'photo', file)
    },
    onSuccess: (uploaded) => { if (uploaded) setForm((current) => current && { ...current, avatarUrl: uploaded.url }) },
  })

  if (!id) {
    return <Screen><Toolbar title={COPY.title} back /><State title={COPY.forbidden} description={COPY.forbiddenHint} /></Screen>
  }
  if (!politician.data || !form) {
    return <Screen><Toolbar title={COPY.title} back />
      <State loading={politician.isPending} title={politician.isPending ? 'Carregando perfil…' : politician.isError ? 'Não foi possível carregar' : COPY.notFound}
        description={politician.isError ? errorMessage(politician.error) : undefined} retry={politician.isError ? () => { void politician.refetch() } : undefined} />
    </Screen>
  }

  const source = politician.data
  const set = (key: keyof PoliticianEditForm) => (value: string) => setForm({ ...form, [key]: value })
  const problem = politicianEditError(form)
  const party = parties.data?.find((p) => p.id === form.partyId) ?? (source.party.id === form.partyId ? source.party : undefined)
  const busy = update.isPending || photo.isPending
  const save = () => {
    const payload = politicianEditPayload(source, form)
    if (Object.keys(payload).length === 0) { router.back(); return }
    update.mutate(payload, { onSuccess: () => router.back() })
  }

  return <Screen>
    <Toolbar title={COPY.title} back right={<Button title="Salvar" loading={update.isPending} disabled={!!problem || photo.isPending} onPress={save} />} />
    <FormScroll>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={form.name || source.name} uri={form.avatarUrl ?? source.avatarUrl} size={84} />
        <Button secondary title={photo.isPending ? PROFILE_IMAGE_COPY.sending : PROFILE_IMAGE_COPY.changePhoto('politicians')} disabled={busy} onPress={() => photo.mutate()} />
        {photo.isSuccess && !!photo.data && <Text style={{ color: colors.positive, fontSize: 12 }}>{COPY.photoSent}</Text>}
        <ErrorText message={photo.isError ? errorMessage(photo.error) : undefined} />
      </View>
      <Field label={COPY.name} value={form.name} onChangeText={set('name')} maxLength={120} editable={!busy} />
      <Field label={COPY.office} value={form.office} onChangeText={set('office')} maxLength={80} editable={!busy} />
      <Field label={COPY.electoralZone} value={form.electoralZone} onChangeText={set('electoralZone')} maxLength={40} editable={!busy} />
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: theme.fonts.medium, fontSize: 13, color: colors.text }}>{COPY.party}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${COPY.party}: ${party?.abbreviation ?? ''}`} disabled={busy} onPress={() => setPartySheet(true)}
          style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: theme.radius.sm, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface }}>
          <Text style={{ color: party ? colors.text : colors.muted, fontSize: 15 }}>{party ? COPY.partyOption(party.abbreviation, party.number) : COPY.partySearch}</Text>
          <ChevronDown size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label={COPY.termStart} value={form.termStart} onChangeText={set('termStart')} placeholder={COPY.datePlaceholder} keyboardType="numbers-and-punctuation" maxLength={10} editable={!busy} /></View>
        <View style={{ flex: 1 }}><Field label={COPY.termEnd} value={form.termEnd} onChangeText={set('termEnd')} placeholder={COPY.datePlaceholder} keyboardType="numbers-and-punctuation" maxLength={10} editable={!busy} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 2 }}><Field label={COPY.city} value={form.city} onChangeText={set('city')} maxLength={80} editable={!busy} /></View>
        <View style={{ flex: 1 }}><Field label={COPY.state} value={form.state} onChangeText={(value) => set('state')(value.toUpperCase())} autoCapitalize="characters" maxLength={2} editable={!busy} /></View>
      </View>
      <Field label={COPY.website} value={form.website} onChangeText={set('website')} placeholder="https://..." autoCapitalize="none" keyboardType="url" editable={!busy} />
      <ErrorText message={problem ?? (update.isError ? errorMessage(update.error) || COPY.saveFailed : undefined)} />
      <Button title={update.isPending ? COPY.saving : COPY.save} loading={update.isPending} disabled={!!problem || photo.isPending} onPress={save} />
    </FormScroll>
    <ChoiceSheet visible={partySheet} title={COPY.party}
      options={(parties.data ?? [source.party]).map((p) => ({ value: p.id, label: `${COPY.partyOption(p.abbreviation, p.number)} · ${p.name}` }))}
      value={form.partyId} onChange={(value) => { set('partyId')(value); setPartySheet(false) }} onClose={() => setPartySheet(false)} />
  </Screen>
}
