import { useState } from 'react'
import { Switch, Text, View } from 'react-native'
import { Redirect } from 'expo-router'
import Moon from 'lucide-react-native/icons/moon'
import Clock from 'lucide-react-native/icons/clock'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CIVIC_PRIVACY_OPTIONS,
  NOTIFICATION_CHANNEL_OPTIONS,
  NOTIFICATION_EVENT_OPTIONS,
  NOTIFICATION_SETTINGS_COPY as COPY,
  QUIET_HOURS_DEFAULT_END,
  quietHoursPatch,
  type AccountPreferenceOption,
  type UserAccountPreferencesView,
} from '@votz/shared-types'
import { ErrorText, State } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { ChoiceSheet } from '../components/choice-sheet'
import { SettingsRow } from '../components/settings-ui'
import { api, errorMessage } from '../lib/api'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'

const KEY = ['users', 'me', 'preferences']
const HOURS = Array.from({ length: 24 }, (_, h) => h)

/** "Notificações e privacidade": canais, tipos de alerta, não perturbe e privacidade cívica. Mesmas opções do site. */
export default function NotificationSettingsScreen() {
  const { colors, theme } = useAppTheme()
  const user = useSession((s) => s.user)
  const client = useQueryClient()
  const [sheet, setSheet] = useState<'start' | 'end' | null>(null)
  const prefs = useQuery({ queryKey: KEY, queryFn: () => api<UserAccountPreferencesView>('/users/me/preferences'), enabled: !!user })
  const update = useMutation({
    mutationFn: (patch: Partial<UserAccountPreferencesView>) => api<UserAccountPreferencesView>('/users/me/preferences', { method: 'PATCH', body: JSON.stringify(patch) }),
    // Muda na hora e volta atrás se o servidor recusar (como no site).
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: KEY })
      const previous = client.getQueryData<UserAccountPreferencesView>(KEY)
      if (previous) client.setQueryData(KEY, { ...previous, ...patch })
      return { previous }
    },
    onError: (_error, _patch, context) => { if (context?.previous) client.setQueryData(KEY, context.previous) },
    onSuccess: (view) => client.setQueryData(KEY, view),
  })
  if (!user) return <Redirect href="/login" />
  const data = prefs.data

  const section = (title: string, desc: string, options: readonly AccountPreferenceOption[]) => data && <View style={{ gap: 4, paddingTop: 14, borderTopWidth: 1, borderColor: colors.border }}>
    <Text accessibilityRole="header" style={{ fontFamily: theme.fonts.heading, fontSize: 17, color: colors.primary }}>{title}</Text>
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 4 }}>{desc}</Text>
    {options.map((option) => <View key={option.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: theme.fonts.medium, fontSize: 15, color: colors.text }}>{option.title}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 17 }}>{option.hint}</Text>
      </View>
      <Switch accessibilityLabel={option.title} value={data[option.key]} onValueChange={(value) => update.mutate({ [option.key]: value })}
        trackColor={{ true: colors.action, false: colors.border }} thumbColor={colors.surface} />
    </View>)}
  </View>

  return <Screen>
    <Toolbar title={COPY.title} back />
    {prefs.isPending ? <State loading title={COPY.loading} />
      : prefs.isError || !data ? <State title="Não foi possível carregar" description={errorMessage(prefs.error)} retry={() => { void prefs.refetch() }} />
        : <FormScroll>
          {section(COPY.channelsTitle, COPY.channelsDesc, NOTIFICATION_CHANNEL_OPTIONS)}
          {section(COPY.eventsTitle, COPY.eventsDesc, NOTIFICATION_EVENT_OPTIONS)}
          <View style={{ gap: 0 }}>
            <SettingsRow icon={<Moon size={18} color={colors.primary} />} title={COPY.quietTitle}
              subtitle={data.quietHoursStart === null ? COPY.quietOff : COPY.quietFrom(data.quietHoursStart)} chevron onPress={() => setSheet('start')} />
            {data.quietHoursStart !== null && <SettingsRow icon={<Clock size={18} color={colors.primary} />} title={COPY.quietUntil(data.quietHoursEnd ?? QUIET_HOURS_DEFAULT_END)}
              chevron onPress={() => setSheet('end')} />}
          </View>
          {section(COPY.civicTitle, COPY.civicDesc, CIVIC_PRIVACY_OPTIONS)}
          <ErrorText message={update.isError ? errorMessage(update.error) : undefined} />
        </FormScroll>}
    {data && <ChoiceSheet visible={sheet === 'start'} title={COPY.quietTitle}
      options={[{ value: 'off', label: COPY.quietOff }, ...HOURS.map((h) => ({ value: String(h), label: COPY.quietFrom(h) }))]}
      value={data.quietHoursStart === null ? 'off' : String(data.quietHoursStart)}
      onChange={(value) => update.mutate(quietHoursPatch(value === 'off' ? null : Number(value), data.quietHoursEnd))}
      onClose={() => setSheet(null)} />}
    {data && <ChoiceSheet visible={sheet === 'end'} title={COPY.quietTitle}
      options={HOURS.map((h) => ({ value: String(h), label: COPY.quietUntil(h) }))}
      value={String(data.quietHoursEnd ?? QUIET_HOURS_DEFAULT_END)}
      onChange={(value) => update.mutate({ quietHoursEnd: Number(value) })}
      onClose={() => setSheet(null)} />}
  </Screen>
}
