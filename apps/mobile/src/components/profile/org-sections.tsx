import { Linking, Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import Svg, { Circle } from 'react-native-svg'
import Globe from 'lucide-react-native/icons/globe'
import MapPin from 'lucide-react-native/icons/map-pin'
import Flame from 'lucide-react-native/icons/flame'
import MessageCircle from 'lucide-react-native/icons/message-circle'
import ArrowUp from 'lucide-react-native/icons/arrow-up'
import {
  COMPANY_SECTOR_LABELS,
  COMPANY_SIZE_LABELS,
  ENTITY_TYPE_LABELS,
  ORG_PROFILE_COPY,
  MANDATOMETER_COPY,
  formatCnpj,
  getCategoryLabel,
  orgPerformanceTiles,
  pressurePct,
  pressureTone,
  slaRows,
  votzScoreText,
  votzScoreTone,
} from '@votz/shared-types'
import { ProfileSection, RateRow, StatTiles, Tag, TransparencyCard, TrustBadge, useToneColor } from './accountability'
import { statusLabels } from '../content-row'
import { relativeTime } from '../../lib/format'
import type { CompanyDetail, EntityDetail } from '../../lib/profile-types'
import type { ReportSummary } from '../../lib/types'
import { useAppTheme } from '../../theme-context'

function WebsiteLink({ url }: { url: string }) {
  const { colors } = useAppTheme()
  return <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(url) }} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
    <Globe size={13} color={colors.muted} />
    <Text style={{ color: colors.primary, fontSize: 12, textDecorationLine: 'underline' }}>{url.replace(/^https?:\/\//, '')}</Text>
  </Pressable>
}

/** Etiquetas, CNPJ, local e site da entidade, logo abaixo do nome (como no cabeçalho do web). */
export function EntityHeader({ entity }: { entity: EntityDetail }) {
  const { colors } = useAppTheme()
  const cnpj = formatCnpj(entity.cnpj)
  const place = [entity.city, entity.state].filter(Boolean).join(', ')
  return <View style={{ gap: 10, marginTop: 10 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      <Tag label={ENTITY_TYPE_LABELS[entity.type] ?? entity.type} tone="primary" />
      {entity.verified && <Tag label={ORG_PROFILE_COPY.verifiedFemale} tone="positive" />}
      {!!cnpj && <Tag label={cnpj} mono />}
      {entity.metrics && <TrustBadge metrics={entity.metrics} />}
    </View>
    {(!!place || !!entity.website) && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6 }}>
      {!!place && <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><MapPin size={13} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{place}</Text></View>}
      {!!entity.website && <WebsiteLink url={entity.website} />}
    </View>}
  </View>
}

/** Razão social, setor, porte, plano, CNPJ e site da empresa (como no cabeçalho do web). */
export function CompanyHeader({ company }: { company: CompanyDetail }) {
  const { colors } = useAppTheme()
  const cnpj = formatCnpj(company.cnpj)
  return <View style={{ gap: 10, marginTop: 6 }}>
    {company.tradeName !== company.legalName && <Text style={{ color: colors.muted, fontSize: 13 }}>{company.legalName}</Text>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      <Tag label={COMPANY_SECTOR_LABELS[company.sector] ?? company.sector} tone="primary" />
      <Tag label={COMPANY_SIZE_LABELS[company.size] ?? company.size} />
      {company.verified && <Tag label={ORG_PROFILE_COPY.verifiedFemale} tone="positive" />}
      {company.plan !== 'STARTER' && <Tag label={company.plan} tone="info" />}
      {!!cnpj && <Tag label={cnpj} mono />}
      {company.metrics && <TrustBadge metrics={company.metrics} />}
    </View>
    {!!company.website && <WebsiteLink url={company.website} />}
  </View>
}

/** Bloco "Desempenho": números de relatos e, na entidade, taxas e indicadores públicos. */
export function OrgPerformanceSection({ name, stats, metrics, transparencyEntityId }: { name: string; stats: EntityDetail['stats']; metrics?: EntityDetail['metrics']; transparencyEntityId?: string }) {
  return <ProfileSection title={ORG_PROFILE_COPY.performanceTitle} subtitle={ORG_PROFILE_COPY.performanceSubtitle(name)}>
    <StatTiles tiles={orgPerformanceTiles(stats)} />
    {metrics && <RateRow metrics={metrics} labels={MANDATOMETER_COPY.rates} />}
    {/* Indicadores públicos de atendimento só existem para entidade e político (a API de analytics não cobre empresa). */}
    {transparencyEntityId && <TransparencyCard orgType="ENTITY" orgId={transparencyEntityId} />}
  </ProfileSection>
}

/** Votz Score com anel de 0 a 100 e a frase que explica a nota. */
export function VotzScoreSection({ kind, score }: { kind: 'entities' | 'companies'; score: number }) {
  const { colors, theme } = useAppTheme()
  const toneColor = useToneColor()
  const value = Math.max(0, Math.min(100, Math.round(score)))
  const size = 84
  const stroke = 10
  const radius = (size - stroke) / 2
  const length = 2 * Math.PI * radius
  return <ProfileSection title={ORG_PROFILE_COPY.scoreTitle}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View accessible accessibilityLabel={`${ORG_PROFILE_COPY.scoreTitle}: ${value} de 100`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.border} strokeWidth={stroke} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={radius} stroke={toneColor(votzScoreTone(score))} strokeWidth={stroke} fill="none"
            strokeDasharray={`${(value / 100) * length} ${length}`} strokeLinecap="round" rotation={-90} origin={`${size / 2}, ${size / 2}`} />
        </Svg>
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 22, color: colors.text }}>{value}</Text>
      </View>
      <Text style={{ flex: 1, color: colors.muted, fontSize: 13, lineHeight: 19 }}>{votzScoreText(kind, score)}</Text>
    </View>
  </ProfileSection>
}

/** Prazos de resposta: por categoria na entidade, um prazo só na empresa. */
export function SlaSection({ entitySla, companySla }: { entitySla?: Record<string, number> | null; companySla?: number }) {
  const { colors, theme } = useAppTheme()
  const rows = slaRows(entitySla)
  if (typeof companySla === 'number') {
    return <ProfileSection title={ORG_PROFILE_COPY.companySlaTitle}>
      <Text style={{ color: colors.text, fontSize: 14 }}>{ORG_PROFILE_COPY.companySlaMax(companySla)}</Text>
    </ProfileSection>
  }
  if (!rows.length) return null
  return <ProfileSection title={ORG_PROFILE_COPY.entitySlaTitle}>
    <View style={{ gap: 8 }}>
      {rows.map((row) => <View key={row.category} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text, fontSize: 13 }}>{row.label}</Text>
        <Text style={{ color: colors.primary, fontSize: 13, fontFamily: theme.fonts.medium }}>{row.hours}h</Text>
      </View>)}
    </View>
  </ProfileSection>
}

/** Unidades (filiais) da empresa. */
export function BranchesSection({ branches }: { branches: CompanyDetail['branches'] }) {
  const { colors, theme } = useAppTheme()
  if (!branches.length) return null
  return <ProfileSection title={ORG_PROFILE_COPY.branchesTitle}>
    <View style={{ gap: 8 }}>
      {branches.map((b) => <View key={b.id} style={{ padding: 12, borderRadius: theme.radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, gap: 2 }}>
        <Text style={{ fontFamily: theme.fonts.medium, fontSize: 14, color: colors.primary }}>{b.name}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{[b.city, b.state].filter(Boolean).join(', ')}</Text>
      </View>)}
    </View>
  </ProfileSection>
}

/** Cartão do relato na lista do perfil: categoria, situação, local, título, pressão, apoios, comentários e data (como no web). */
export function ProfileReportRow({ report }: { report: ReportSummary }) {
  const { colors, theme } = useAppTheme()
  const toneColor = useToneColor()
  const location = [report.city, report.state].filter(Boolean).join(', ')
  const score = report.pressureScore ?? 0
  const pressureColor = toneColor(pressureTone(score))
  return <Pressable accessibilityRole="button" accessibilityLabel={`Abrir relato: ${report.title}`} onPress={() => router.push({ pathname: '/report/[id]', params: { id: report.id } })}
    style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 8, backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      {!!report.category && <Tag label={getCategoryLabel(report.category)} />}
      <Tag label={statusLabels[report.status] ?? report.status} tone={report.status === 'RESOLVED' ? 'positive' : report.status === 'DISPUTED' ? 'warning' : report.status === 'OPEN' ? 'action' : 'info'} />
      {!!location && <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, flexShrink: 1 }}>{location}</Text>}
    </View>
    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 16, color: colors.primary }}>{report.title}</Text>
    {typeof report.pressureScore === 'number' && <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Flame size={12} color={pressureColor} /><Text style={{ color: colors.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>{ORG_PROFILE_COPY.pressure}</Text></View>
        <Text style={{ color: colors.muted, fontSize: 11, fontFamily: theme.fonts.body }}>{ORG_PROFILE_COPY.pressurePoints(score)}</Text>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: `${pressurePct(score)}%`, height: 4, backgroundColor: pressureColor }} /></View>
    </View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View accessible accessibilityLabel={`${report._count.votes} apoios`} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><ArrowUp size={13} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{report._count.votes}</Text></View>
      <View accessible accessibilityLabel={`${report._count.comments} comentários`} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><MessageCircle size={13} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{report._count.comments}</Text></View>
      <Text style={{ marginLeft: 'auto', color: colors.muted, fontSize: 12 }}>{relativeTime(report.createdAt)}</Text>
    </View>
  </Pressable>
}
