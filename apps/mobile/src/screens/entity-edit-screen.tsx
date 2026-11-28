import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useMutation } from '@tanstack/react-query'
import ChevronDown from 'lucide-react-native/icons/chevron-down'
import {
  ENTITY_EDIT_COPY as COPY,
  ENTITY_SLA_CATEGORIES,
  ENTITY_TYPE_EDIT_OPTIONS,
  PROFILE_IMAGE_COPY,
  entityEditError,
  entityEditForm,
  entityEditPayload,
  type EntityEditForm,
} from '@votz/shared-types'
import { Avatar, Button, ErrorText, Field, State } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { ChoiceSheet } from '../components/choice-sheet'
import { useDetail } from '../hooks/use-content'
import { pickProfileImage, uploadProfileImage, useUpdateOrgProfile } from '../hooks/use-profile-admin'
import { errorMessage } from '../lib/api'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'
import type { EntityDetail } from '../lib/profile-types'

/** "Editar perfil" da entidade: os mesmos campos e prazos do web (/entidade/:id/editar). */
export default function EntityEditScreen() {
  const { colors, theme } = useAppTheme()
  const activeContext = useSession((s) => s.activeContext)
  const id = activeContext?.type === 'ENTITY' ? activeContext.id : ''
  const entity = useDetail<EntityDetail>('entities', id)
  const update = useUpdateOrgProfile('entities', id)
  const [form, setForm] = useState<EntityEditForm | null>(null)
  const [typeSheet, setTypeSheet] = useState(false)
  const loaded = useRef(false)
  useEffect(() => {
    if (!entity.data || loaded.current) return
    loaded.current = true
    setForm(entityEditForm(entity.data))
  }, [entity.data])
  const logo = useMutation({
    mutationFn: async () => {
      const file = await pickProfileImage('photo')
      if (!file) return null
      return uploadProfileImage('entities', 'photo', file)
    },
    onSuccess: (uploaded) => { if (uploaded) setForm((current) => current && { ...current, logoUrl: uploaded.url }) },
  })

  if (!id) {
    return <Screen><Toolbar title={COPY.title} back /><State title={COPY.forbidden} description={COPY.forbiddenHint} /></Screen>
  }
  if (!entity.data || !form) {
    return <Screen><Toolbar title={COPY.title} back />
      <State loading={entity.isPending} title={entity.isPending ? 'Carregando perfil…' : entity.isError ? 'Não foi possível carregar' : COPY.notFound}
        description={entity.isError ? errorMessage(entity.error) : undefined} retry={entity.isError ? () => { void entity.refetch() } : undefined} />
    </Screen>
  }

  const source = entity.data
  const set = (key: 'legalName' | 'city' | 'state' | 'website') => (value: string) => setForm({ ...form, [key]: value })
  const problem = entityEditError(form)
  const busy = update.isPending || logo.isPending
  const typeLabel = ENTITY_TYPE_EDIT_OPTIONS.find((o) => o.value === form.type)?.label ?? form.type
  const save = () => {
    const payload = entityEditPayload(source, form)
    if (Object.keys(payload).length === 0) { router.back(); return }
    update.mutate(payload, { onSuccess: () => router.back() })
  }

  return <Screen>
    <Toolbar title={COPY.title} back right={<Button title="Salvar" loading={update.isPending} disabled={!!problem || logo.isPending} onPress={save} />} />
    <FormScroll>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={form.legalName || source.legalName} uri={form.logoUrl ?? source.logoUrl} size={84} />
        <Button secondary title={logo.isPending ? PROFILE_IMAGE_COPY.sending : PROFILE_IMAGE_COPY.changePhoto('entities')} disabled={busy} onPress={() => logo.mutate()} />
        {logo.isSuccess && !!logo.data && <Text style={{ color: colors.positive, fontSize: 12 }}>{COPY.logoSent}</Text>}
        <ErrorText message={logo.isError ? errorMessage(logo.error) : undefined} />
      </View>
      <Field label={COPY.legalName} value={form.legalName} onChangeText={set('legalName')} maxLength={160} editable={!busy} />
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: theme.fonts.medium, fontSize: 13, color: colors.text }}>{COPY.type}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`${COPY.type}: ${typeLabel}`} disabled={busy} onPress={() => setTypeSheet(true)}
          style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: theme.radius.sm, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface }}>
          <Text style={{ color: colors.text, fontSize: 15 }}>{typeLabel}</Text>
          <ChevronDown size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 2 }}><Field label={COPY.city} value={form.city} onChangeText={set('city')} maxLength={80} editable={!busy} /></View>
        <View style={{ flex: 1 }}><Field label={COPY.state} value={form.state} onChangeText={(value) => set('state')(value.toUpperCase())} autoCapitalize="characters" maxLength={2} editable={!busy} /></View>
      </View>
      <Field label={COPY.website} value={form.website} onChangeText={set('website')} placeholder="https://..." autoCapitalize="none" keyboardType="url" editable={!busy} />
      <Text accessibilityRole="header" style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary, marginTop: 6 }}>{COPY.slaTitle}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {ENTITY_SLA_CATEGORIES.map(({ key, label }) => <View key={key} style={{ width: '47%' }}>
          <Field label={label} value={form.slaHours[key] ?? ''} placeholder={COPY.slaPlaceholder} keyboardType="number-pad" maxLength={4} editable={!busy}
            onChangeText={(value) => setForm({ ...form, slaHours: { ...form.slaHours, [key]: value.replace(/\D/g, '') } })} />
        </View>)}
      </View>
      <ErrorText message={problem ?? (update.isError ? errorMessage(update.error) || COPY.saveFailed : undefined)} />
      <Button title={update.isPending ? COPY.saving : COPY.save} loading={update.isPending} disabled={!!problem || logo.isPending} onPress={save} />
    </FormScroll>
    <ChoiceSheet visible={typeSheet} title={COPY.type} options={ENTITY_TYPE_EDIT_OPTIONS} value={form.type}
      onChange={(value) => { setForm({ ...form, type: value }); setTypeSheet(false) }} onClose={() => setTypeSheet(false)} />
  </Screen>
}
