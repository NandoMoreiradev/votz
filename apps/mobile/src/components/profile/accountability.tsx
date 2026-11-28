import { useState, type PropsWithChildren } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  ANALYTICS_METRIC_DICTIONARY,
  PUBLIC_ANALYTICS_PERIODS,
  TRANSPARENCY_COPY,
  getCategoryLabel,
  rateTone,
  type AnalyticsMetricKey,
  type ProfileTone,
} from '@votz/shared-types'
import { ChoiceChips } from '../report-lifecycle'
import { usePublicAnalytics } from '../../hooks/use-profile-accountability'
import type { CategoryStat, MonthlyVolumeDatum, ProfileMetrics } from '../../lib/profile-types'
import { useAppTheme } from '../../theme-context'

/** Cor do tema para cada tom de número (as mesmas regras do web, em @votz/shared-types). */
export function useToneColor() {
  const { colors } = useAppTheme()
  return (tone: ProfileTone) =>
    tone === 'positive' ? colors.positive : tone === 'warning' ? colors.warning : tone === 'action' ? colors.action : tone === 'info' ? colors.info : colors.muted
}

/** Bloco do perfil (Mandatômetro, Desempenho, Partido…): título, subtítulo e conteúdo. */
export function ProfileSection({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  const { colors, theme } = useAppTheme()
  return <View style={{ backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.border, paddingHorizontal: 16, paddingVertical: 16, gap: 12 }}>
    <View style={{ gap: 3 }}>
      <Text accessibilityRole="header" style={{ fontFamily: theme.fonts.heading, fontSize: 17, color: colors.primary }}>{title}</Text>
      {!!subtitle && <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{subtitle}</Text>}
    </View>
    {children}
  </View>
}

/** Grade de números com cor e, quando houver, barra de proporção. */
export function StatTiles({ tiles }: { tiles: readonly { key: string; label: string; value: number | string; tone: ProfileTone; pct?: number }[] }) {
  const { colors, theme } = useAppTheme()
  const toneColor = useToneColor()
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {tiles.map((tile) => {
      const color = toneColor(tile.tone)
      return <View key={tile.key} accessible accessibilityLabel={`${tile.label}: ${tile.value}`} style={{ flexGrow: 1, flexBasis: '30%', minWidth: 96, padding: 12, borderRadius: theme.radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, gap: 4 }}>
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 22, color }}>{typeof tile.value === 'number' ? tile.value.toLocaleString('pt-BR') : tile.value}</Text>
        <Text style={{ color: colors.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{tile.label}</Text>
        {typeof tile.pct === 'number' && <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden', marginTop: 4 }}><View style={{ width: `${Math.min(100, tile.pct)}%`, height: 4, backgroundColor: color }} /></View>}
      </View>
    })}
  </View>
}

/** Taxas de resposta, resolução e contestação (MetricsBar do web). */
export function RateRow({ metrics, labels }: { metrics: ProfileMetrics; labels: { response: string; resolution: string; contestation: string } }) {
  return <StatTiles tiles={[
    { key: 'response', label: labels.response, value: `${metrics.responseRate}%`, tone: rateTone(metrics.responseRate) },
    { key: 'resolution', label: labels.resolution, value: `${metrics.resolutionRate}%`, tone: rateTone(metrics.resolutionRate) },
    { key: 'contestation', label: labels.contestation, value: `${metrics.contestationRate}%`, tone: rateTone(metrics.contestationRate, 'lowerIsBetter') },
  ]} />
}

/** Etiqueta pequena do cabeçalho (cargo, partido, número, situação, selo). */
export function Tag({ label, tone = 'muted', mono = false }: { label: string; tone?: ProfileTone | 'primary'; mono?: boolean }) {
  const { colors, theme } = useAppTheme()
  const toneColor = useToneColor()
  const color = tone === 'primary' ? colors.primary : toneColor(tone)
  return <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft }}>
    <Text style={{ color, fontSize: 11, fontFamily: mono ? theme.fonts.body : theme.fonts.medium, letterSpacing: mono ? 0 : 0.4, textTransform: mono ? 'none' : 'uppercase' }}>{label}</Text>
  </View>
}

export function TrustBadge({ metrics }: { metrics: ProfileMetrics }) {
  return <Tag label={`${metrics.trustBadge ? '★ ' : ''}${metrics.classification}`} tone={metrics.trustBadge ? 'positive' : 'muted'} />
}

export function TopCategories({ data, title }: { data: readonly CategoryStat[]; title: string }) {
  const { colors, theme } = useAppTheme()
  const top = data.slice(0, 5)
  if (!top.length) return null
  const max = top[0]?.count || 1
  return <ProfileSection title={title}>
    <View style={{ gap: 10 }}>
      {top.map((c) => <View key={c.category} style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.text, fontSize: 13 }}>{getCategoryLabel(c.category)}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, fontFamily: theme.fonts.medium }}>{c.count}</Text>
        </View>
        <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: `${(c.count / max) * 100}%`, height: 5, backgroundColor: colors.action }} /></View>
      </View>)}
    </View>
  </ProfileSection>
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export function MonthlyVolume({ data, title }: { data: readonly MonthlyVolumeDatum[] | undefined; title: string }) {
  const { colors } = useAppTheme()
  if (!data?.length) return null
  const max = Math.max(...data.map((d) => d.count), 1)
  return <ProfileSection title={title}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 72 }}>
      {data.map(({ month, count }) => <View key={month} accessible accessibilityLabel={`${MONTHS[Number(month.split('-')[1]) - 1] ?? month}: ${count} relato${count === 1 ? '' : 's'}`} style={{ flex: 1, height: `${Math.max(4, (count / max) * 100)}%`, borderRadius: 3, backgroundColor: count === max ? colors.action : colors.badgeBg, opacity: count === max ? 1 : 0.55 }} />)}
    </View>
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {data.map(({ month }) => <Text key={month} style={{ flex: 1, textAlign: 'center', color: colors.muted, fontSize: 10 }}>{MONTHS[Number(month.split('-')[1]) - 1] ?? ''}</Text>)}
    </View>
  </ProfileSection>
}

/** Indicadores públicos de atendimento (PublicTransparencyCard do web). Toque no nome mostra a definição. */
export function TransparencyCard({ orgType, orgId }: { orgType: 'POLITICIAN' | 'ENTITY'; orgId: string }) {
  const { colors, theme } = useAppTheme()
  const [period, setPeriod] = useState<string>('30d')
  const [info, setInfo] = useState<AnalyticsMetricKey | null>(null)
  const query = usePublicAnalytics(orgType, orgId, period)
  if (query.isPending) return <Text style={{ color: colors.muted, fontSize: 13 }}>{TRANSPARENCY_COPY.loading}</Text>
  if (query.isError || !query.data) return null
  const data = query.data
  const ratio = (value: number | null | undefined, unit = '%') => (value === null || value === undefined ? '—' : `${value}${unit}`)
  const items: { key: AnalyticsMetricKey; label: string; value: string }[] = [
    { key: 'volume', label: TRANSPARENCY_COPY.volume, value: data.kpis.volume === null ? '—' : String(data.kpis.volume) },
    { key: 'resolution_rate', label: TRANSPARENCY_COPY.resolution, value: ratio(data.kpis.resolutionRate.value) },
    { key: 'first_response_median_h', label: TRANSPARENCY_COPY.firstResponse, value: ratio(data.kpis.firstResponseMedianH, 'h') },
    { key: 'response_rate', label: TRANSPARENCY_COPY.responseRate, value: ratio(data.kpis.responseRate.value) },
  ]
  return <View style={{ gap: 10, padding: 12, borderRadius: theme.radius.sm, borderWidth: 1, borderColor: colors.border }}>
    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 14, color: colors.primary }}>{TRANSPARENCY_COPY.title}</Text>
    <ChoiceChips options={PUBLIC_ANALYTICS_PERIODS.map((p) => ({ value: p.value, label: p.label }))} value={period} onChange={setPeriod} />
    {data.suppressed
      ? <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{TRANSPARENCY_COPY.suppressed(data.minCellSize)}</Text>
      : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {items.map((item) => <Pressable key={item.key} accessibilityRole="button" accessibilityHint="Mostra como este número é calculado" onPress={() => setInfo(info === item.key ? null : item.key)} style={{ flexGrow: 1, flexBasis: '45%', padding: 10, borderRadius: theme.radius.sm, backgroundColor: colors.soft, gap: 3 }}>
          <Text style={{ color: colors.muted, fontSize: 11 }}>{item.label} ⓘ</Text>
          <Text style={{ fontFamily: theme.fonts.heading, fontSize: 18, color: colors.primary }}>{item.value}</Text>
        </Pressable>)}
      </View>}
    {info && <View style={{ padding: 10, borderRadius: theme.radius.sm, backgroundColor: colors.tint, gap: 4 }}>
      <Text style={{ fontFamily: theme.fonts.medium, fontSize: 13, color: colors.primary }}>{ANALYTICS_METRIC_DICTIONARY[info].name}</Text>
      <Text style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>{ANALYTICS_METRIC_DICTIONARY[info].definition}</Text>
    </View>}
    <Text style={{ color: colors.muted, fontSize: 11 }}>{TRANSPARENCY_COPY.sample(data.sampleSize, data.definitionVersion)}</Text>
  </View>
}
