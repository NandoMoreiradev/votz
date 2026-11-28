import { useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, Share, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { router, type Href } from 'expo-router'
import { useMutation } from '@tanstack/react-query'
import MoreHorizontal from 'lucide-react-native/icons/more-horizontal'
import BadgeCheck from 'lucide-react-native/icons/badge-check'
import MapPin from 'lucide-react-native/icons/map-pin'
import CalendarDays from 'lucide-react-native/icons/calendar-days'
import UserPen from 'lucide-react-native/icons/user-pen'
import Palette from 'lucide-react-native/icons/palette'
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal'
import ShieldCheck from 'lucide-react-native/icons/shield-check'
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check'
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right'
import Newspaper from 'lucide-react-native/icons/newspaper'
import ScrollText from 'lucide-react-native/icons/scroll-text'
import Inbox from 'lucide-react-native/icons/inbox'
import Clock from 'lucide-react-native/icons/clock'
import Megaphone from 'lucide-react-native/icons/megaphone'
import Store from 'lucide-react-native/icons/store'
import LogOut from 'lucide-react-native/icons/log-out'
import KeyRound from 'lucide-react-native/icons/key-round'
import Bell from 'lucide-react-native/icons/bell'
import Camera from 'lucide-react-native/icons/camera'
import { CLAIM_COPY, INVITE_COPY, PROFILE_ACTION_COPY, citizenStats, inviteMessage, inviteUrl, profileTabLabel, MANDATOMETER_COPY, ORG_PROFILE_COPY, ORG_SWITCH_COPY, OWNER_SHORTCUT_LABELS, PROFILE_IMAGE_COPY, ownerShortcuts, type OwnerShortcutId, PROPOSTA_STATUS_FILTERS, REPORT_PERIOD_FILTERS, THEME_PREFERENCE_LABELS, periodToFrom, profileView, reportFilters, type ProfileTab, type ThemePreference } from '@votz/shared-types'
import Lock from 'lucide-react-native/icons/lock'
import { Avatar, Button, ErrorText, IconButton, State, TabStrip, styles } from '../components/ui'
import { Screen, Toolbar } from '../components/screen'
import { ActionSheet, type SheetItem } from '../components/action-sheet'
import { ChoiceSheet } from '../components/choice-sheet'
import { ConfirmModal } from '../components/confirm-modal'
import { OrgContextSheet } from '../components/org-context-sheet'
import { PostCard } from '../components/content-row'
import { FloatingCompose } from '../components/floating-compose'
import { MandateHeader, MandatometerSection, PartySection, PropostaRow } from '../components/profile/politician-sections'
import { MonthlyVolume, TopCategories } from '../components/profile/accountability'
import { BranchesSection, CompanyHeader, EntityHeader, OrgPerformanceSection, ProfileReportRow, SlaSection, VotzScoreSection } from '../components/profile/org-sections'
import { ChoiceChips } from '../components/report-lifecycle'
import { DebateRow } from './debates-screen'
import { usePropostas, type PublicProposta } from '../hooks/use-politician-tools'
import { useProfileImageChange } from '../hooks/use-profile-admin'
import { usePoliticianDebates } from '../hooks/use-profile-accountability'
import type { CompanyDetail, EntityDetail, PoliticianDetail } from '../lib/profile-types'
import { useDetail, useFollowing, useProfilePosts, useProfileReports, useToggleFollow } from '../hooks/use-content'
import { useConversationAction, useConversationCapabilities } from '../hooks/use-conversations'
import { useMyProfiles } from '../hooks/use-org-context'
import { KIND_BY_ORG, ORG_BY_KIND } from '../hooks/use-page-inbox'
import { errorMessage } from '../lib/api'
import { useSession } from '../lib/session'
import { useContextNotesEnabled } from '../hooks/use-context-notes'
import { useSurveysEnabled } from '../hooks/use-surveys'
import { useAppTheme } from '../theme-context'
import type { Debate, PostDto, ProfileKind, PublicProfile, ReportSummary } from '../lib/types'

/** Onde o dono edita cada tipo de perfil (no web: /perfil, /politico/:id/editar, /entidade/:id/editar, /empresa/:id/editar). */
const EDIT_HREF: Record<ProfileKind, Href> = {
  users: '/edit-profile',
  politicians: '/politico-editar' as Href,
  entities: '/entidade-editar' as Href,
  companies: '/empresa-editar' as Href,
}
/** Atalhos de quem administra a página (mesma lista do web, sem o Painel de dados). */
const SHORTCUT_HREF: Record<OwnerShortcutId, Href> = {
  'new-proposal': '/proposta-nova' as Href,
  'entity-sla': '/entidade-prazos' as Href,
}

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'SYSTEM', label: 'Automático (sistema)' },
  { value: 'LIGHT', label: 'Claro' },
  { value: 'DARK', label: 'Escuro' },
]

export default function ProfileScreen({ kind, id, tabs = false }: { kind: ProfileKind; id: string; tabs?: boolean }) {
  const user = useSession((s) => s.user)
  const activeContext = useSession((s) => s.activeContext)
  const myProfiles = useMyProfiles(!!user)
  const contextEnabled = useContextNotesEnabled()
  const surveysEnabled = useSurveysEnabled()
  const { preference: themePref, setPreference: setThemePref, colors, theme } = useAppTheme()
  const [accountSheetOpen, setAccountSheetOpen] = useState(false)
  const [themeSheetOpen, setThemeSheetOpen] = useState(false)
  const [contextSheetOpen, setContextSheetOpen] = useState(false)
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null)
  const own = kind === 'users' && user?.id === id
  const profile = useDetail<PublicProfile>(kind, id)
  const capabilities = useConversationCapabilities()
  // Regras de quem vê o quê: as mesmas do web (packages/shared-types/src/profile-view.ts).
  const view = profileView(
    { kind, id, verified: profile.data?.verified, status: profile.data?.status },
    { userId: user?.id ?? null, activeContext, orgs: myProfiles.data?.orgs, messagingEnabled: !!capabilities.data?.messagingEnabled },
  )
  const editHref = EDIT_HREF[kind]
  const imageChange = useProfileImageChange(kind, id)
  const shortcuts = ownerShortcuts(kind, view)
  const posts = useProfilePosts(kind, id)
  // Filtros da lista de relatos (situação e período), os mesmos do web para cada tipo de perfil.
  const filters = reportFilters(kind)
  const [reportStatus, setReportStatus] = useState('')
  const [periodDays, setPeriodDays] = useState(0)
  const reports = useProfileReports(kind, id, { status: reportStatus || undefined, from: periodToFrom(periodDays) })
  const following = useFollowing(kind, id, !!user && view.showFollow)
  const toggle = useToggleFollow(kind, id)
  const startChat = useConversationAction()
  const pageOrgType = ORG_BY_KIND[kind]
  const logout = useMutation({ mutationFn: () => useSession.getState().logout() })
  const visibleTabs = view.tabs
  const [tab, setTab] = useState<ProfileTab>(visibleTabs[0] ?? 'posts')
  const politician = kind === 'politicians' ? (profile.data as PoliticianDetail | undefined) : undefined
  const entity = kind === 'entities' ? (profile.data as EntityDetail | undefined) : undefined
  const company = kind === 'companies' ? (profile.data as CompanyDetail | undefined) : undefined
  const orgStats = entity?.stats ?? company?.stats
  const [propostaStatus, setPropostaStatus] = useState('')
  const propostas = usePropostas({ politicoId: id, status: propostaStatus || undefined }, kind === 'politicians' && tab === 'propostas')
  const debates = usePoliticianDebates(id, kind === 'politicians' && tab === 'debates')
  const name = profile.data?.name || profile.data?.tradeName || profile.data?.legalName || user?.name || 'Perfil'
  const paged = tab === 'posts' ? posts : reports
  const current = tab === 'propostas' ? propostas : tab === 'debates' ? debates : paged
  type Row = PostDto | ReportSummary | PublicProposta | Debate
  const data: Row[] = tab === 'posts' ? posts.data?.pages.flatMap((page) => page.data) || []
    : tab === 'reports' ? reports.data?.pages.flatMap((page) => page.data) || []
      : tab === 'propostas' ? propostas.data?.data ?? [] : debates.data?.data ?? []
  const emptyTitle = tab === 'posts' ? 'Nenhuma publicação ainda' : tab === 'reports' ? ORG_PROFILE_COPY.emptyReports(kind, !!reportStatus || !!periodDays)
    : tab === 'propostas' ? (propostaStatus ? MANDATOMETER_COPY.emptyPropostasFiltered : MANDATOMETER_COPY.emptyPropostas) : MANDATOMETER_COPY.emptyDebates
  const profileData = profile.data

  const hasOrgs = (myProfiles.data?.orgs.length ?? 0) > 0
  const accountItems: SheetItem[] = [
    ...(hasOrgs
      ? [
          {
            key: 'switch-context',
            label: 'Atuar como',
            subtitle: activeContext ? activeContext.name : 'Perfil pessoal (cidadão)',
            icon: <ArrowLeftRight size={20} color={colors.primary} />,
            onPress: () => setContextSheetOpen(true),
          },
        ]
      : []),
    ...(activeContext?.type === 'POLITICIAN'
      ? [
          { key: 'mandato', label: 'Caixa do Mandato', icon: <Inbox size={20} color={colors.primary} />, onPress: () => router.push('/mandato' as Href) },
          { key: 'nova-proposta', label: 'Nova proposta', icon: <ScrollText size={20} color={colors.primary} />, onPress: () => router.push('/proposta-nova' as Href) },
        ]
      : []),
    ...(activeContext?.type === 'ENTITY'
      ? [
          { key: 'prazos', label: 'Prazos e fila (SLA)', icon: <Clock size={20} color={colors.primary} />, onPress: () => router.push('/entidade-prazos' as Href) },
          { key: 'consultas', label: 'Consultas públicas', icon: <ClipboardCheck size={20} color={colors.primary} />, onPress: () => router.push('/entidade-consultas' as Href) },
        ]
      : []),
    ...(activeContext?.type === 'COMPANY'
      ? [
          { key: 'anuncios', label: 'Anúncios e relatórios', icon: <Megaphone size={20} color={colors.primary} />, onPress: () => router.push('/empresa-anuncios' as Href) },
          { key: 'empresa-editar', label: 'Empresa, SLA e filiais', icon: <Store size={20} color={colors.primary} />, onPress: () => router.push('/empresa-editar' as Href) },
        ]
      : []),
    { key: 'edit', label: 'Editar perfil', icon: <UserPen size={20} color={colors.primary} />, onPress: () => router.push('/edit-profile') },
    { key: 'security', label: 'Segurança da conta', subtitle: 'Senha, autenticador e sessões', icon: <KeyRound size={20} color={colors.primary} />, onPress: () => router.push('/seguranca' as Href) },
    { key: 'notifications', label: 'Notificações e privacidade', icon: <Bell size={20} color={colors.primary} />, onPress: () => router.push('/preferencias-notificacoes' as Href) },
    { key: 'propostas', label: 'Propostas', icon: <ScrollText size={20} color={colors.primary} />, onPress: () => router.push('/propostas' as Href) },
    { key: 'imprensa', label: 'Portal de Imprensa', icon: <Newspaper size={20} color={colors.primary} />, onPress: () => router.push('/imprensa' as Href) },
    { key: 'pedidos-imprensa', label: 'Pedidos da imprensa', icon: <Inbox size={20} color={colors.primary} />, onPress: () => router.push('/pedidos-da-imprensa' as Href) },
    {
      key: 'theme',
      label: 'Aparência',
      subtitle: THEME_PREFERENCE_LABELS[themePref],
      icon: <Palette size={20} color={colors.primary} />,
      onPress: () => setThemeSheetOpen(true),
    },
    { key: 'ads', label: 'Preferências de anúncios', icon: <SlidersHorizontal size={20} color={colors.primary} />, onPress: () => router.push('/ad-preferences') },
    ...(contextEnabled
      ? [{ key: 'context', label: 'Contexto da Comunidade', icon: <ShieldCheck size={20} color={colors.primary} />, onPress: () => router.push('/contexto' as Href) }]
      : []),
    ...(surveysEnabled
      ? [{ key: 'surveys', label: 'Pesquisa Votz', icon: <ClipboardCheck size={20} color={colors.primary} />, onPress: () => router.push('/pesquisas' as Href) }]
      : []),
    { key: 'privacidade', label: 'Privacidade e dados', subtitle: 'Baixar seus dados ou encerrar a conta', icon: <Lock size={20} color={colors.primary} />, onPress: () => router.push('/privacidade' as Href) },
    { key: 'logout', label: 'Sair da conta', danger: true, icon: <LogOut size={20} color={colors.action} />, onPress: () => logout.mutate() },
  ]

  // Números do cabeçalho: cidadão com a lista compartilhada com o web; páginas institucionais com o que a API devolve.
  const orgStatList = [
    { key: 'followers', label: profileData?.followersCount === 1 ? 'Seguidor' : 'Seguidores', value: profileData?.followersCount },
    { key: 'posts', label: 'Publicações', value: posts.data?.pages[0]?.meta.total },
    { key: 'reports', label: 'Relatos recebidos', value: orgStats?.total ?? politician?.mandatometer?.total ?? reports.data?.pages[0]?.meta.total },
    ...(typeof profileData?.votzScore === 'number' && !entity && !company ? [{ key: 'score', label: 'Votz Score', value: profileData.votzScore }] : []),
  ].map((stat) => ({ key: stat.key, label: stat.label, value: typeof stat.value === 'number' ? stat.value.toLocaleString('pt-BR') : '—' }))
  const stats = kind === 'users' && profileData ? citizenStats(profileData, posts.data?.pages[0]?.meta.total) : orgStatList

  const header = profileData && <>
    {own && activeContext && (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          paddingHorizontal: 16,
          paddingVertical: 10,
          backgroundColor: colors.tint,
          borderBottomWidth: 0.5,
          borderBottomColor: colors.border,
        }}
      >
        <Pressable
          style={{ flex: 1 }}
          onPress={() =>
            router.push({
              pathname: '/profile/[kind]/[id]',
              params: { kind: KIND_BY_ORG[activeContext.type], id: activeContext.id },
            })
          }
        >
          <Text style={{ fontFamily: theme.fonts.body, fontSize: 11, color: colors.muted }}>
            Atuando como perfil institucional
          </Text>
          <Text style={{ fontFamily: theme.fonts.medium, fontSize: 14, color: colors.primary }} numberOfLines={1}>
            {activeContext.name} →
          </Text>
        </Pressable>
        <Button title="Trocar" secondary onPress={() => setContextSheetOpen(true)} />
      </View>
    )}
    <View>
      {profileData.coverUrl
        ? <Image source={profileData.coverUrl} recyclingKey={profileData.coverUrl} accessibilityLabel="Capa do perfil" style={{ width: '100%', aspectRatio: 3, backgroundColor: colors.badgeBg }} contentFit="cover" />
        : <View style={{ height: 92, backgroundColor: colors.badgeBg, overflow: 'hidden' }}><View style={{ width: '35%', height: 3, backgroundColor: colors.action, position: 'absolute', bottom: 0 }} /><Image source={require('../../assets/votz-foreground.png')} style={{ position: 'absolute', right: 6, top: -30, width: 180, height: 180, opacity: 0.22 }} contentFit="contain" /></View>}
      {/* Dono da página troca capa e foto/logomarca ali mesmo, como no web. */}
      {view.showImageEdit && kind !== 'users' && <View style={{ position: 'absolute', top: 8, right: 8, flexDirection: 'row', gap: 6 }}>
        {(['photo', 'cover'] as const).map((image) => {
          const label = image === 'cover' ? PROFILE_IMAGE_COPY.changeCover : PROFILE_IMAGE_COPY.changePhoto(kind)
          const sending = imageChange.isPending && imageChange.variables === image
          return <Pressable key={image} accessibilityRole="button" accessibilityLabel={label} disabled={imageChange.isPending} onPress={() => imageChange.mutate(image)}
            style={{ minHeight: 34, paddingHorizontal: 11, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.scrim, opacity: imageChange.isPending && !sending ? 0.5 : 1 }}>
            <Camera size={14} color={colors.onAccent} />
            <Text style={{ color: colors.onAccent, fontFamily: theme.fonts.medium, fontSize: 12 }}>{sending ? PROFILE_IMAGE_COPY.sending : label}</Text>
          </Pressable>
        })}
      </View>}
    </View>
    <View style={{ paddingHorizontal: 16, paddingBottom: 18, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ marginTop: -36, borderWidth: 4, borderColor: colors.surface, borderRadius: 44, backgroundColor: colors.surface }}>
          <Avatar name={name} uri={profileData.avatarUrl || profileData.logoUrl} size={72} />
        </View>
        <View style={{ paddingTop: 12, flexShrink: 1, alignItems: 'flex-end' }}>
          {view.isManager
            ? <Button title={PROFILE_ACTION_COPY.edit} secondary onPress={() => router.push(editHref)} />
            : view.showFollow && <Button title={following.data?.following ? PROFILE_ACTION_COPY.following : PROFILE_ACTION_COPY.follow} secondary={!!following.data?.following} loading={toggle.isPending || following.isLoading} disabled={!!user && following.isError} onPress={() => user ? toggle.mutate() : router.push('/login')} />}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}><Text style={{ fontFamily: theme.fonts.heading, fontSize: 22, lineHeight: 28, color: colors.primary, flexShrink: 1 }}>{name}</Text>{profileData.verified && <BadgeCheck size={18} color={colors.action} />}</View>
      {!!profileData.username && <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>@{profileData.username}</Text>}
      {politician ? <MandateHeader politician={politician} /> : entity ? <EntityHeader entity={entity} /> : company ? <CompanyHeader company={company} /> : !!profileData.office && <Text style={{ color: colors.action, fontFamily: theme.fonts.medium, fontSize: 13, marginTop: 6 }}>{profileData.office}</Text>}
      {!!(profileData.bio || profileData.description) && <Text style={[styles.text, { color: colors.text, marginTop: 10 }]}>{profileData.bio || profileData.description}</Text>}
      {own && !profileData.bio && <Pressable accessibilityRole="button" onPress={() => router.push('/edit-profile')} style={{ paddingVertical: 8 }}><Text style={{ color: colors.muted, fontSize: 13 }}>Conte à comunidade um pouco sobre você.</Text></Pressable>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6, marginTop: 10 }}>{!!profileData.city && <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><MapPin size={13} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>{[profileData.city, profileData.state].filter(Boolean).join(', ')}</Text></View>}{!!profileData.createdAt && <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><CalendarDays size={13} color={colors.muted} /><Text style={{ color: colors.muted, fontSize: 12 }}>Desde {new Date(profileData.createdAt).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}</Text></View>}</View>
      {own && <Button title={PROFILE_ACTION_COPY.invite} secondary style={{ marginTop: 14 }}
        onPress={() => { void Share.share({ title: INVITE_COPY.shareTitle, message: inviteMessage(inviteUrl(user?.id)) }).catch(() => {}) }} />}
      {(view.showMessage || view.report.visible) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {view.showMessage && pageOrgType && (
            <Button
              title={PROFILE_ACTION_COPY.message}
              secondary
              style={{ flex: 1, minWidth: 130 }}
              onPress={() => router.push({ pathname: '/conversation/page', params: { orgType: pageOrgType, orgId: id, name } })}
            />
          )}
          {view.report.visible && (
            <Button
              title={PROFILE_ACTION_COPY.report}
              secondary
              style={{ flex: 1, minWidth: 130 }}
              disabled={!view.report.enabled}
              onPress={() => user ? router.push({ pathname: '/compose', params: { kind: 'reports', recipientType: kind === 'politicians' ? 'POLITICIAN' : kind === 'companies' ? 'COMPANY' : 'ENTITY', recipientId: id, recipientName: name } }) : router.push('/login')}
            />
          )}
          {view.showMessage && kind === 'users' && (
            <Button
              title={PROFILE_ACTION_COPY.message}
              secondary
              style={{ flex: 1, minWidth: 130 }}
              loading={startChat.isPending}
              onPress={() => startChat.mutate({ path: '/direct', body: { targetUserId: id } }, { onSuccess: (conversation) => router.push({ pathname: '/conversation/[id]', params: { id: conversation.id } }), onError: (error) => setNotice({ title: 'Não foi possível enviar o pedido', message: errorMessage(error) }) })}
            />
          )}
        </View>
      )}
      {!!view.report.disabledReason && <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{view.report.disabledReason}</Text>}
      {(shortcuts.length > 0 || view.showClaim) && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {shortcuts.map((shortcut) => <Button key={shortcut} title={OWNER_SHORTCUT_LABELS[shortcut]} secondary style={{ flex: 1, minWidth: 150 }} onPress={() => router.push(SHORTCUT_HREF[shortcut])} />)}
        {view.showClaim && (kind === 'politicians' || kind === 'entities') && <Button title={CLAIM_COPY.button} secondary style={{ flex: 1, minWidth: 150 }} onPress={() => router.push({ pathname: '/reivindicar' as never, params: { kind, id } })} />}
      </View>}
      {view.showSwitchPrompt && <View style={{ marginTop: 12, padding: 12, borderRadius: theme.radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, gap: 10 }}>
        <Text style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>{ORG_SWITCH_COPY.prompt(kind, name)}</Text>
        <Button title={ORG_SWITCH_COPY.button} secondary onPress={() => setContextSheetOpen(true)} />
      </View>}
      <ErrorText message={imageChange.isError ? errorMessage(imageChange.error) : undefined} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 14 }}>{stats.map((stat) => <View key={stat.key} accessible accessibilityLabel={`${stat.value} ${stat.label}`} style={{ gap: 3 }}><Text style={{ fontFamily: theme.fonts.medium, fontSize: 16, color: colors.primary }}>{stat.value}</Text><Text style={{ color: colors.muted, fontSize: 11 }}>{stat.label}</Text></View>)}</View>
      <ErrorText message={toggle.isError ? errorMessage(toggle.error) : logout.isError ? errorMessage(logout.error) : undefined} />
      {following.isError && <Button secondary title="Consultar acompanhamento" onPress={() => { void following.refetch() }} />}
    </View>
    {politician && <>
      <MandatometerSection politician={politician} />
      <PartySection politician={politician} />
      <MonthlyVolume data={politician.monthlyVolume} title={MANDATOMETER_COPY.volumeTitle} />
      <TopCategories data={politician.mandatometer?.byCategory ?? []} title={MANDATOMETER_COPY.topCategoriesTitle} />
    </>}
    {entity && <>
      <OrgPerformanceSection name={name} stats={entity.stats} metrics={entity.metrics} transparencyEntityId={entity.id} />
      <VotzScoreSection kind="entities" score={entity.votzScore} />
      <MonthlyVolume data={entity.monthlyVolume} title={ORG_PROFILE_COPY.volumeTitle} />
      <TopCategories data={entity.stats?.byCategory ?? []} title={ORG_PROFILE_COPY.topCategoriesTitle} />
      <SlaSection entitySla={entity.slaHours} />
    </>}
    {company && <>
      <OrgPerformanceSection name={name} stats={company.stats} metrics={company.metrics} />
      <BranchesSection branches={company.branches ?? []} />
      <VotzScoreSection kind="companies" score={company.votzScore} />
      <MonthlyVolume data={company.monthlyVolume} title={ORG_PROFILE_COPY.volumeTitle} />
      <TopCategories data={company.stats?.byCategory ?? []} title={ORG_PROFILE_COPY.topCategoriesTitle} />
      {typeof company.slaHours === 'number' && <SlaSection companySla={company.slaHours} />}
    </>}
    <TabStrip tabs={visibleTabs.map((value) => ({ value, label: profileTabLabel(kind, value) }))} value={tab} onChange={setTab} />
    {tab === 'propostas' && <View style={{ paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
      <ChoiceChips options={PROPOSTA_STATUS_FILTERS.map((f) => ({ value: f.value, label: f.label }))} value={propostaStatus} onChange={setPropostaStatus} />
    </View>}
    {tab === 'reports' && filters.status.length > 0 && <View style={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
      <ChoiceChips options={filters.status.map((f) => ({ value: f.value, label: f.label }))} value={reportStatus} onChange={setReportStatus} />
      {filters.period && <ChoiceChips options={REPORT_PERIOD_FILTERS.map((p) => ({ value: String(p.days), label: p.label }))} value={String(periodDays)} onChange={(v) => setPeriodDays(Number(v))} />}
    </View>}
  </>

  return <Screen tabs={tabs}><Toolbar title={tabs ? 'Meu perfil' : name} back={!tabs} right={own ? <IconButton label="Opções da conta" onPress={() => setAccountSheetOpen(true)}><MoreHorizontal size={23} color={colors.primary} /></IconButton> : undefined} />
    {!profileData ? <State loading={profile.isPending} title={profile.isPending ? 'Abrindo perfil…' : 'Não foi possível abrir'} description={profile.isError ? errorMessage(profile.error) : undefined} retry={() => { void profile.refetch() }} /> : <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList style={{ backgroundColor: colors.background }} data={data} keyExtractor={(item) => item.id} contentContainerStyle={{ paddingBottom: 84 }} ListHeaderComponent={header}
        renderItem={({ item }) => tab === 'posts' ? <PostCard post={item as PostDto} /> : tab === 'propostas' ? <PropostaRow proposta={item as PublicProposta} /> : tab === 'debates' ? <DebateRow debate={item as Debate} /> : <ProfileReportRow report={item as ReportSummary} />}
        refreshing={current.isRefetching && !paged.isFetchingNextPage} onRefresh={() => { void profile.refetch(); void current.refetch() }}
        onEndReached={() => { if ((tab === 'posts' || tab === 'reports') && paged.hasNextPage && !paged.isFetching && !paged.isFetchNextPageError) void paged.fetchNextPage() }} onEndReachedThreshold={0.3}
        ListEmptyComponent={<State loading={current.isPending} title={current.isPending ? 'Carregando…' : current.isError ? 'Não foi possível carregar' : emptyTitle} retry={current.isError ? () => { void current.refetch() } : undefined} />}
        ListFooterComponent={tab !== 'posts' && tab !== 'reports' ? undefined : paged.isFetchingNextPage ? <ActivityIndicator color={colors.action} style={{ padding: 18 }} /> : paged.isFetchNextPageError ? <State title="Não foi possível carregar mais" retry={() => { void paged.fetchNextPage() }} /> : undefined}
      />
      {own && <FloatingCompose />}
    </View>}
    <ActionSheet visible={accountSheetOpen} title="Sua conta" items={accountItems} onClose={() => setAccountSheetOpen(false)} />
    <ChoiceSheet
      visible={themeSheetOpen}
      title="Aparência"
      subtitle="Escolha o tema salvo no seu perfil"
      options={THEME_OPTIONS}
      value={themePref}
      onChange={setThemePref}
      onClose={() => setThemeSheetOpen(false)}
    />
    <OrgContextSheet visible={contextSheetOpen} onClose={() => setContextSheetOpen(false)} />
    <ConfirmModal
      visible={!!notice}
      title={notice?.title ?? ''}
      message={notice?.message}
      onClose={() => setNotice(null)}
    />
  </Screen>
}
