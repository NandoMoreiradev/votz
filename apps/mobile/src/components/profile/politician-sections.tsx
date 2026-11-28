import { Linking, Pressable, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import MapPin from 'lucide-react-native/icons/map-pin'
import Globe from 'lucide-react-native/icons/globe'
import {
  MANDATOMETER_COPY,
  commitmentFacts,
  commitmentTiles,
  mandateProgress,
  mandatometerTiles,
} from '@votz/shared-types'
import { ProfileSection, RateRow, StatTiles, Tag, TransparencyCard, TrustBadge } from './accountability'
import { PROPOSTA_STATUS_LABELS } from '../../app/propostas'
import type { PublicProposta } from '../../hooks/use-politician-tools'
import type { PoliticianDetail } from '../../lib/profile-types'
import { relativeTime } from '../../lib/format'
import { useAppTheme } from '../../theme-context'

/** Etiquetas, local, site e período do mandato, logo abaixo do nome (como no cabeçalho do web). */
export function MandateHeader({ politician }: { politician: PoliticianDetail }) {
  const { colors, theme } = useAppTheme()
  const ended = politician.status === 'ENCERRADO'
  const away = politician.status === 'AFASTADO'
  const pct = mandateProgress(politician.termStart, politician.termEnd)
  const place = [politician.city, politician.state].filter(Boolean).join(', ')
  return <View style={{ gap: 10, marginTop: 10 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      <Tag label={politician.office} tone="primary" />
      <Tag label={politician.party.abbreviation} tone="action" />
      <Tag label={`Nº ${politician.party.number}`} mono />
      {(ended || away) && <Tag label={MANDATOMETER_COPY.statusTag[politician.status]} tone={away ? 'warning' : 'muted'} />}
      {politician.verified && <Tag label="✓ Verificado" tone="positive" />}
      {politician.metrics && politician.status === 'ATIVO' && <TrustBadge metrics={politician.metrics} />}
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><MapPin size={13} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{[politician.electoralZone, place].filter(Boolean).join(' — ')}</Text></View>
      {!!politician.website && <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(politician.website!) }} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Globe size={13} color={colors.muted} /><Text style={{ color: colors.primary, fontSize: 12, textDecorationLine: 'underline' }}>{politician.website.replace(/^https?:\/\//, '')}</Text></Pressable>}
    </View>
    <Text style={{ color: colors.muted, fontSize: 12, fontFamily: theme.fonts.body }}>{MANDATOMETER_COPY.term(politician.termStart, politician.termEnd)}</Text>
    {(ended || away) && <View style={{ padding: 12, borderRadius: theme.radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft }}>
      <Text style={{ color: away ? colors.warning : colors.muted, fontSize: 13, lineHeight: 19 }}>{ended ? MANDATOMETER_COPY.endedBanner(politician.termEnd) : MANDATOMETER_COPY.awayBanner}</Text>
    </View>}
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{ended ? MANDATOMETER_COPY.progressEnded : MANDATOMETER_COPY.progressActive}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{ended ? MANDATOMETER_COPY.ended : MANDATOMETER_COPY.progressDone(pct)}</Text>
      </View>
      <View accessible accessibilityLabel={`${MANDATOMETER_COPY.progressActive}: ${pct}%`} style={{ height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 6, backgroundColor: colors.primary }} />
      </View>
    </View>
  </View>
}

/** Mandatômetro completo: números, taxas, compromissos avocados e indicadores públicos. */
export function MandatometerSection({ politician }: { politician: PoliticianDetail }) {
  const { colors, theme } = useAppTheme()
  const m = politician.mandatometer
  const c = m?.commitments
  const facts = m ? commitmentFacts(m, politician.metrics) : []
  return <ProfileSection title={MANDATOMETER_COPY.title} subtitle={MANDATOMETER_COPY.subtitle(politician.name)}>
    <StatTiles tiles={mandatometerTiles(m)} />
    {politician.metrics && <RateRow metrics={politician.metrics} labels={MANDATOMETER_COPY.rates} />}
    {m && c && <View style={{ gap: 10, paddingTop: 4 }}>
      <View style={{ gap: 3 }}>
        <Text style={{ fontFamily: theme.fonts.medium, fontSize: 15, color: colors.primary }}>{MANDATOMETER_COPY.commitmentsTitle}</Text>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>{MANDATOMETER_COPY.commitmentsSubtitle}</Text>
      </View>
      <StatTiles tiles={commitmentTiles(c)} />
      {facts.map((fact) => <Text key={fact} style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>• {fact}</Text>)}
    </View>}
    <TransparencyCard orgType="POLITICIAN" orgId={politician.id} />
  </ProfileSection>
}

export function PartySection({ politician }: { politician: PoliticianDetail }) {
  const { colors, theme } = useAppTheme()
  const party = politician.party
  return <ProfileSection title={MANDATOMETER_COPY.partyTitle}>
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      {party.logoUrl
        ? <Image source={party.logoUrl} accessibilityLabel={`Logo do ${party.abbreviation}`} style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.soft }} contentFit="contain" />
        : <View style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: colors.soft }} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary }}>{party.abbreviation}</Text>
        <Text style={{ color: colors.text, fontSize: 13 }}>{party.name}</Text>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{MANDATOMETER_COPY.partyNumber(party.number)}</Text>
      </View>
    </View>
  </ProfileSection>
}

export function PropostaRow({ proposta }: { proposta: PublicProposta }) {
  const { colors, theme } = useAppTheme()
  return <Pressable accessibilityRole="button" accessibilityLabel={`Abrir proposta: ${proposta.titulo}`} onPress={() => router.push({ pathname: '/propostas/[id]', params: { id: proposta.id } })}
    style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 5, backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
    <Text style={{ fontSize: 11, color: colors.muted }}>{PROPOSTA_STATUS_LABELS[proposta.status] ?? proposta.status} · {relativeTime(proposta.createdAt)}</Text>
    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 16, color: colors.primary }}>{proposta.titulo}</Text>
    <Text style={{ color: colors.muted, fontSize: 12 }}>▲ {proposta.totalApoios} · ▼ {proposta.totalRejeicoes}</Text>
  </Pressable>
}

