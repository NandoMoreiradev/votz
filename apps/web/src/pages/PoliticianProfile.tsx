import { useState } from 'react'
import { MandatometerCommitments } from '../components/report-lifecycle/MandatometerCommitments'
import styled, { useTheme } from 'styled-components'
import { useParams, Link } from 'react-router-dom'
import { Navbar } from '../components/layout/Navbar'
import { socialCover } from '../components/ui/social'
import { FollowButton, FollowersCount } from '../components/profile/FollowBits'
import { COVER_UPLOAD, CoverEditButton, ProfileImageDialog, photoUploadPath, useSaveProfileImage, type ImageKind } from '../components/profile/ProfileImageDialog'
import { CategoryBadge, StatusBadge } from '../components/ui/Badge'
import { PressureBar } from '../components/ui/PressureBar'
import { usePolitician, usePoliticianReports } from '../hooks/usePoliticians'
import { usePoliticianPropostas, PublicProposta } from '../hooks/usePropostas'
import { useDebates } from '../hooks/useDebates'
import { useAuthStore } from '../store/auth.store'
import { useProfileView } from '../hooks/useProfileView'
import { ProfileLoadError } from '../components/profile/ProfileLoadError'
import { ProfileOrgPosts } from '../components/profile/ProfileOrgPosts'
import { ProfileTabBar } from '../components/profile/ProfileTabBar'
import { ProfileLinkBtn } from '../components/profile/profile-actions'
import { OrgContextPrompt } from '../components/ui/OrgContextPrompt'
import { CLAIM_COPY, OWNER_SHORTCUT_LABELS, PROFILE_ACTION_COPY, ownerShortcuts } from '@votz/shared-types'
import { PageMessageButton } from '../components/page-inbox/PageMessageButton'
import { HandleLine } from '../components/page-inbox/PageInboxUi'
import { PropostaStatusBadge } from '../components/ui/Badge'
import { VolumeChart } from '../components/profile/VolumeChart'
import { MetricsBar } from '../components/profile/MetricsBar'
import { TrustBadge } from '../components/profile/TrustBadge'
import { PublicTransparencyCard } from '../components/analytics/PublicTransparencyCard'
import {
  MANDATOMETER_COPY,
  PROPOSTA_STATUS_FILTERS as PROPOSTA_STATUS_TABS,
  REPORT_PERIOD_FILTERS as PERIOD_OPTIONS,
  REPORT_STATUS_FILTERS as STATUS_TABS,
  formatProfileMonth as formatDate,
  mandateProgress,
  periodToFrom,
  type ProfileTab,
} from '@votz/shared-types'
import { CategoryStat } from '../types/api'

// ── Layout ──────────────────────────────────────────────────────────────────

const Page = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.neutral};
`

const Content = styled.div`
  max-width: 1480px;
  margin: 0 auto;
  padding: 24px 32px 64px;

  @media (max-width: 820px) { padding: 16px 16px 48px; }
`

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 24px;
  transition: color 0.15s;
  &:hover { color: ${({ theme }) => theme.colors.text}; }
`

const TwoCol = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 24px;
  align-items: start;

  @media (max-width: 1100px) { grid-template-columns: minmax(0, 1fr) 300px; }
  @media (max-width: 820px) { grid-template-columns: 1fr; }
`

const MainCol = styled.div`
  min-width: 0;
`
const SideCol = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 80px;

  @media (max-width: 820px) { position: static; }
`

// ── Header ──────────────────────────────────────────────────────────────────

const HeaderCard = styled.div<{ $cover?: string | null }>`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  padding: 28px;
  margin-bottom: 20px;
  ${socialCover}
`

const HeaderTop = styled.div`
  display: flex;
  gap: 18px;
  align-items: flex-start;
  margin-bottom: 20px;

  @media (max-width: 480px) { flex-direction: column; gap: 12px; }
`

const AvatarLink = styled(Link)<{ $src: string | null }>`
  margin-top: -54px;
  box-shadow: 0 0 0 4px ${({ theme }) => theme.colors.white};
  width: 80px;
  height: 80px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${({ $src, theme }) =>
    $src ? `url(${$src}) center/cover` : theme.colors.neutral};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primaryText};
  border: 2px solid ${({ theme }) => theme.colors.border};
  text-decoration: none;
`

const Info = styled.div` flex: 1; `

const Name = styled.h1`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes['2xl']};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 8px;
`

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
`

const Tag = styled.span<{ $variant?: 'office' | 'party' | 'verified' | 'number' | 'encerrado' | 'afastado' }>`
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  padding: 2px 9px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ $variant, theme }) =>
    $variant === 'party' ? theme.colors.action + '18' :
    $variant === 'verified' ? theme.colors.positive + '18' :
    $variant === 'number' ? theme.colors.neutral :
    $variant === 'encerrado' ? theme.colors.muted + '18' :
    $variant === 'afastado' ? theme.colors.warning + '18' :
    theme.colors.primaryText + '14'};
  color: ${({ $variant, theme }) =>
    $variant === 'party' ? theme.colors.action :
    $variant === 'verified' ? theme.colors.positive :
    $variant === 'number' ? theme.colors.muted :
    $variant === 'encerrado' ? theme.colors.muted :
    $variant === 'afastado' ? theme.colors.warning :
    theme.colors.primaryText};
  text-transform: ${({ $variant }) => $variant === 'number' ? 'none' : 'uppercase'};
  letter-spacing: ${({ $variant }) => $variant === 'number' ? '0' : '0.04em'};
  ${({ $variant }) => $variant === 'number' && 'font-family: "JetBrains Mono", monospace;'}
`

const EncerradoBanner = styled.div`
  margin-top: 14px;
  padding: 12px 16px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.muted + '12'};
  border: 1px solid ${({ theme }) => theme.colors.muted + '30'};
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
  line-height: 1.5;
`

const Location = styled.span`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
`

const Term = styled.p`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  font-family: ${({ theme }) => theme.fonts.mono};
  margin-top: 4px;
`

const Bio = styled.p`
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.colors.muted};
  line-height: 1.55;
  margin-top: 10px;
  font-style: italic;
`

const CtaRow = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 14px;
  flex-wrap: wrap;
`

const ReportCta = ProfileLinkBtn

// Mandate progress bar
const MandateProgress = styled.div`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`

const ProgressLabel = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 6px;
`

const ProgressTrack = styled.div<{ $pct: number }>`
  height: 8px;
  border-radius: 4px;
  background: ${({ theme }) => theme.colors.border};
  overflow: hidden;
  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${({ $pct }) => Math.min($pct, 100)}%;
    background: ${({ theme }) => theme.colors.primaryText};
    border-radius: 4px;
    transition: width 0.6s ease;
  }
`

// ── Mandatômetro ─────────────────────────────────────────────────────────────

const MandCard = styled.section`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 18px 20px;
  margin-bottom: 20px;

  @media (max-width: 480px) { padding: 16px 14px; }
`

const MandTitle = styled.h2`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 2px;
`

const MandSub = styled.p`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  margin: 0 0 12px;
`

const MGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 1000px) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  @media (max-width: 520px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
`

const MCard = styled.div<{ $color: string }>`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ $color }) => $color + '10'};
  border: 1px solid ${({ $color }) => $color + '25'};
`

const MValue = styled.span<{ $color: string }>`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 1.25rem;
  line-height: 1.2;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ $color }) => $color};
`

const MLabel = styled.span`
  font-size: 0.6875rem;
  color: ${({ theme }) => theme.colors.muted};
  text-transform: uppercase;
  letter-spacing: 0.04em;
`

const MBar = styled.div<{ $pct: number; $color: string }>`
  height: 4px;
  border-radius: 2px;
  background: ${({ theme }) => theme.colors.border};
  overflow: hidden;
  margin-top: 4px;
  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${({ $pct }) => Math.min($pct, 100)}%;
    background: ${({ $color }) => $color};
    border-radius: 2px;
    transition: width 0.5s ease;
  }
`

// ── Sidebar ──────────────────────────────────────────────────────────────────

const SideCard = styled.div`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 20px;
`

const SideTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 14px;
`

const CatRow = styled.div` display: flex; flex-direction: column; gap: 10px; `
const CatItem = styled.div``
const CatLabel = styled.div` display: flex; justify-content: space-between; margin-bottom: 4px; `
const CatName = styled.span` font-size: 0.8125rem; color: ${({ theme }) => theme.colors.text}; `
const CatCount = styled.span` font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; font-family: ${({ theme }) => theme.fonts.mono}; `
const CatBar = styled.div<{ $pct: number }>`
  height: 5px; border-radius: 3px; background: ${({ theme }) => theme.colors.border}; overflow: hidden;
  &::after { content: ''; display: block; height: 100%; width: ${({ $pct }) => $pct}%; background: ${({ theme }) => theme.colors.action}; border-radius: 3px; transition: width 0.5s ease; }
`

// Party card
const PartyCard = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`

const PartyLogo = styled.div<{ $src: string | null }>`
  width: 48px;
  height: 48px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ $src, theme }) =>
    $src ? `url(${$src}) center/cover no-repeat` : theme.colors.border};
  flex-shrink: 0;
  border: 1px solid ${({ theme }) => theme.colors.border};
`

const PartyInfo = styled.div``
const PartyAbbr = styled.div`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
`
const PartyName = styled.div`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
`
const PartyNumber = styled.div`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-top: 2px;
`

// ── Reports ──────────────────────────────────────────────────────────────────

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  flex-wrap: wrap;
  gap: 10px;
`

const SectionTitle = styled.h2`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
`

const StatusTabs = styled.div` display: flex; gap: 6px; flex-wrap: wrap; `
const StatusTab = styled.button<{ $active: boolean }>`
  padding: 5px 12px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ $active, theme }) => $active ? theme.colors.primary : theme.colors.border};
  background: ${({ $active, theme }) => $active ? theme.colors.primary : 'transparent'};
  color: ${({ $active, theme }) => $active ? theme.colors.onAccent : theme.colors.muted};
  font-size: 0.8125rem;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;
  transition: all 0.15s;
  &:hover { border-color: ${({ theme }) => theme.colors.primaryText}; color: ${({ $active, theme }) => $active ? theme.colors.onAccent : theme.colors.primaryText}; }
`

const ReportList = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 14px;
  @media (max-width: 520px) { grid-template-columns: 1fr; }
`
const ReportCard = styled(Link)`
  display: block;
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 18px 20px;
  transition: all 0.15s;
  &:hover { border-color: ${({ theme }) => theme.colors.borderStrong}; box-shadow: ${({ theme }) => theme.shadows.md}; transform: translateY(-1px); }
`
const RHeader = styled.div` display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 8px; `
const RBadges = styled.div` display: flex; gap: 8px; flex-wrap: wrap; `
const RLocation = styled.span` font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; flex-shrink: 0; `
const RTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 12px;
`
const RFooter = styled.div` display: flex; align-items: center; gap: 14px; margin-top: 10px; `
const RStat = styled.span` font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; font-family: ${({ theme }) => theme.fonts.mono}; `
const Dot = styled.span` color: ${({ theme }) => theme.colors.border}; `
const RAgo = styled.span` margin-left: auto; font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; `

const Pagination = styled.div` display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 20px; `
const PageBtn = styled.button<{ $active?: boolean }>`
  min-width: 34px; height: 34px; padding: 0 8px;
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ theme, $active }) => $active ? theme.colors.primary : theme.colors.border};
  background: ${({ theme, $active }) => $active ? theme.colors.primary : theme.colors.white};
  color: ${({ theme, $active }) => $active ? theme.colors.onAccent : theme.colors.text};
  font-size: 0.875rem; cursor: pointer; transition: all 0.15s;
  &:disabled { opacity: 0.4; cursor: not-allowed; }
`

const FilterRow = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 14px;
`

const PeriodTab = styled.button<{ $active: boolean }>`
  padding: 4px 11px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ $active, theme }) => $active ? theme.colors.primaryText + '80' : theme.colors.border};
  background: ${({ $active, theme }) => $active ? theme.colors.primaryText + '14' : 'transparent'};
  color: ${({ $active, theme }) => $active ? theme.colors.primaryText : theme.colors.muted};
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;
  transition: all 0.15s;
  &:hover {
    border-color: ${({ theme }) => theme.colors.primaryText + '80'};
    color: ${({ theme }) => theme.colors.primaryText};
  }
`

const Skeleton = styled.div`
  background: ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  animation: pulse 1.4s ease-in-out infinite;
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
`

const Empty = styled.p`
  text-align: center; color: ${({ theme }) => theme.colors.muted}; padding: 40px 0;
`

// ── Propostas ─────────────────────────────────────────────────────────────────

const PropostaCard = styled(Link)`
  display: block;
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 18px 20px;
  transition: all 0.15s;
  &:hover { border-color: ${({ theme }) => theme.colors.borderStrong}; box-shadow: ${({ theme }) => theme.shadows.md}; transform: translateY(-1px); }
`

const PCardBadges = styled.div` display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; `
const PCardTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 10px;
`
const PCardFooter = styled.div` display: flex; gap: 12px; align-items: center; `
const PCardStat = styled.span` font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; font-family: ${({ theme }) => theme.fonts.mono}; `
const PCardDate = styled.span` font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; margin-left: auto; `


// ── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (d === 0) return 'hoje'
  if (d === 1) return 'ontem'
  if (d < 30) return `${d}d`
  return `${Math.floor(d / 30)}m`
}

const CAT_LABELS: Record<string, string> = {
  HEALTH: 'Saúde', MOBILITY: 'Mobilidade', SAFETY: 'Segurança', EDUCATION: 'Educação',
  SANITATION: 'Saneamento', HOUSING: 'Habitação', ENVIRONMENT: 'Meio Ambiente',
  INFRASTRUCTURE: 'Infraestrutura', URBAN_SERVICES: 'Serviços Urbanos',
  CORRUPTION: 'Corrupção', ACCESSIBILITY: 'Acessibilidade', SOCIAL_WELFARE: 'Assistência Social', OTHER: 'Outro',
}


// ── Componente ───────────────────────────────────────────────────────────────



export function PoliticianProfile() {
  const t = useTheme()
  const { id } = useParams<{ id: string }>()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [periodDays, setPeriodDays] = useState(0)
  const [activeTab, setActiveTab] = useState<ProfileTab>('reports')
  const [propostaPage, setPropostaPage] = useState(1)
  const [propostaStatusFilter, setPropostaStatusFilter] = useState('')
  const { user: currentUser } = useAuthStore()
  const { data: politician, isLoading, isError, error, refetch } = usePolitician(id!)
  const { data: reports, isLoading: loadingReports, isError: reportsError, error: reportsErr, refetch: refetchReports } = usePoliticianReports(
    id!, page, statusFilter || undefined, periodToFrom(periodDays),
  )
  const { data: propostas, isLoading: loadingPropostas } = usePoliticianPropostas(
    id!,
    propostaPage,
    propostaStatusFilter || undefined,
  )

  const view = useProfileView({ kind: 'politicians', id: id!, verified: politician?.verified, status: politician?.status })
  const canEdit = view.isManager
  const { data: debates } = useDebates({ politicianId: id! })
  const [imageDialog, setImageDialog] = useState<ImageKind | null>(null)
  const saveImage = useSaveProfileImage('politicians', id!, ['politician', id])

  const m = politician?.mandatometer
  const ignoredPct = m && m.total > 0 ? Math.round((m.open / m.total) * 100) : 0
  const disputedPct = m && m.total > 0 ? Math.round((m.disputed / m.total) * 100) : 0
  const termPct = politician ? mandateProgress(politician.termStart, politician.termEnd) : 0

  const topCategories: CategoryStat[] = m?.byCategory?.slice(0, 5) ?? []
  const maxCatCount = topCategories[0]?.count ?? 1

  function handleTabChange(value: string) {
    setStatusFilter(value)
    setPage(1)
  }

  function handlePeriodChange(days: number) {
    setPeriodDays(days)
    setPage(1)
  }

  function handlePropostaTabChange(value: string) {
    setPropostaStatusFilter(value)
    setPropostaPage(1)
  }

  return (
    <Page>
      <Navbar />
      {imageDialog && politician && (
        <ProfileImageDialog
          kind={imageDialog}
          title={imageDialog === 'cover' ? 'capa' : 'foto de perfil'}
          currentUrl={imageDialog === 'cover' ? politician.coverUrl ?? null : politician.avatarUrl}
          uploadPath={imageDialog === 'cover' ? COVER_UPLOAD : photoUploadPath('politicians')}
          onSave={(url) => saveImage(imageDialog, url)}
          onClose={() => setImageDialog(null)}
        />
      )}
      <Content>
        <BackLink to="/">← Início</BackLink>

        {/* Header */}
        {isLoading ? (
          <HeaderCard>
            <div style={{ display: 'flex', gap: 18, marginBottom: 20 }}>
              <Skeleton style={{ width: 80, height: 80, borderRadius: '50%' }} />
              <div style={{ flex: 1 }}>
                <Skeleton style={{ width: '50%', height: 28, marginBottom: 8 }} />
                <Skeleton style={{ width: '30%', height: 18 }} />
              </div>
            </div>
            <Skeleton style={{ height: 80 }} />
          </HeaderCard>
        ) : politician ? (
          <>
          <HeaderCard $cover={politician.coverUrl}>
            {canEdit && <CoverEditButton onClick={() => setImageDialog('cover')} onPhoto={() => setImageDialog('photo')} />}
            <HeaderTop>
              <AvatarLink to={`/politico/${politician.id}`} $src={politician.avatarUrl ?? null}>
                {!politician.avatarUrl && politician.name.charAt(0)}
              </AvatarLink>
              <Info>
                <Name>{politician.name}</Name>
                <HandleLine username={(politician as { username?: string | null }).username} />
                <FollowersCount count={politician.followersCount} />
                <MetaRow>
                  <Tag $variant="office">{politician.office}</Tag>
                  <Tag $variant="party">{politician.party.abbreviation}</Tag>
                  <Tag $variant="number">Nº {politician.party.number}</Tag>
                  {politician.status === 'ENCERRADO' && (
                    <Tag $variant="encerrado">Mandato Encerrado</Tag>
                  )}
                  {politician.status === 'AFASTADO' && (
                    <Tag $variant="afastado">Afastado</Tag>
                  )}
                  {politician.verified && <Tag $variant="verified">✓ Verificado</Tag>}
                  {politician.metrics && politician.status === 'ATIVO' && (
                    <TrustBadge
                      classification={politician.metrics.classification}
                      trustBadge={politician.metrics.trustBadge}
                    />
                  )}
                </MetaRow>
                <MetaRow>
                  <Location>
                    📍 {politician.electoralZone} — {[politician.city, politician.state].filter(Boolean).join(', ')}
                  </Location>
                  {politician.website && (
                    <a
                      href={politician.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: '0.8125rem', color: t.colors.muted }}
                    >
                      {politician.website.replace(/^https?:\/\//, '')}
                    </a>
                  )}
                </MetaRow>
                <Term>
                  Mandato: {formatDate(politician.termStart)} → {formatDate(politician.termEnd)}
                </Term>
                <CtaRow>
                  {view.showFollow && <FollowButton targetType="POLITICIAN" targetId={politician.id} />}
                  {view.report.enabled ? (
                    <ReportCta to={`/novo?recipientType=POLITICIAN&recipientId=${politician.id}&recipientName=${encodeURIComponent(politician.name)}`}>
                      {PROFILE_ACTION_COPY.report}
                    </ReportCta>
                  ) : (
                    <ReportCta
                      to="#"
                      onClick={(e) => e.preventDefault()}
                      aria-disabled="true"
                      title={view.report.disabledReason ?? undefined}
                      style={{ opacity: 0.4, cursor: 'not-allowed', pointerEvents: 'none' }}
                    >
                      {PROFILE_ACTION_COPY.report}
                    </ReportCta>
                  )}
                  {canEdit && (
                    <ReportCta to={`/politico/${politician.id}/editar`} $variant="outline">
                      {PROFILE_ACTION_COPY.edit}
                    </ReportCta>
                  )}
                  {view.showOwnerShortcuts && (
                    <ReportCta to="/painel-dados" $variant="solid">
                      Painel de dados
                    </ReportCta>
                  )}
                  {ownerShortcuts('politicians', view).includes('new-proposal') && (
                    <ReportCta to="/proposta/nova" $variant="positive">
                      {OWNER_SHORTCUT_LABELS['new-proposal']}
                    </ReportCta>
                  )}
                  {view.showMessage && <PageMessageButton orgType="POLITICIAN" orgId={politician.id} />}
                  {view.showClaim && (
                    <ReportCta
                      to={`/reivindicar/politico/${politician.id}`}
                      $variant="outline"
                    >
                      {CLAIM_COPY.button}
                    </ReportCta>
                  )}
                </CtaRow>
                {view.report.disabledReason && (
                  <p style={{ margin: '8px 0 0', fontSize: '0.8125rem' }}>{view.report.disabledReason}</p>
                )}
                {view.showSwitchPrompt && (
                    <OrgContextPrompt orgName={politician.name} kind="politicians" />
                  )}
              </Info>
            </HeaderTop>

            {/* Mandate status banner */}
            {politician.status === 'ENCERRADO' && (
              <EncerradoBanner>
                {MANDATOMETER_COPY.endedBanner(politician.termEnd)}
              </EncerradoBanner>
            )}
            {politician.status === 'AFASTADO' && (
              <EncerradoBanner style={{ background: t.colors.warning + '12', borderColor: t.colors.warning + '30', color: t.colors.warning }}>
                {MANDATOMETER_COPY.awayBanner}
              </EncerradoBanner>
            )}

            {/* Mandate progress */}
            <MandateProgress>
              <ProgressLabel>
                <span>{politician.status === 'ENCERRADO' ? MANDATOMETER_COPY.progressEnded : MANDATOMETER_COPY.progressActive}</span>
                <span>{politician.status === 'ENCERRADO' ? MANDATOMETER_COPY.ended : MANDATOMETER_COPY.progressDone(termPct)}</span>
              </ProgressLabel>
              <ProgressTrack $pct={termPct} />
            </MandateProgress>

          </HeaderCard>

          <MandCard>
            <MandTitle>{MANDATOMETER_COPY.title}</MandTitle>
            <MandSub>{MANDATOMETER_COPY.subtitle(politician.name)}</MandSub>
            <MGrid>
              <MCard $color={t.colors.muted}>
                <MValue $color={t.colors.muted}>{m?.total ?? 0}</MValue>
                <MLabel>Total</MLabel>
              </MCard>
              <MCard $color={t.colors.positive}>
                <MValue $color={t.colors.positive}>{m?.resolved ?? 0}</MValue>
                <MLabel>Resolvidos</MLabel>
              </MCard>
              <MCard $color={t.colors.info}>
                <MValue $color={t.colors.info}>{m?.inProgress ?? 0}</MValue>
                <MLabel>Em andamento</MLabel>
              </MCard>
              <MCard $color={t.colors.action}>
                <MValue $color={t.colors.action}>{m?.open ?? 0}</MValue>
                <MLabel>Sem resposta</MLabel>
                <MBar $pct={ignoredPct} $color={t.colors.action} />
              </MCard>
              <MCard $color={t.colors.warning}>
                <MValue $color={t.colors.warning}>{m?.disputed ?? 0}</MValue>
                <MLabel>Contestados</MLabel>
                <MBar $pct={disputedPct} $color={t.colors.warning} />
              </MCard>
            </MGrid>

            {politician.metrics && <MetricsBar metrics={politician.metrics} />}
            <MandatometerCommitments m={m} metrics={politician.metrics} />
            <PublicTransparencyCard
              orgType="POLITICIAN"
              orgId={politician.id}
              showOwnerPanelLink={canEdit}
            />
          </MandCard>
          </>
        ) : (
          <ProfileLoadError kind="politicians" error={isError ? error : { response: { status: 404 } }} onRetry={() => { void refetch() }} />
        )}

        {politician && (
          <TwoCol>
            {/* Main */}
            <MainCol>
              {currentUser && canEdit && (
                <p style={{ margin: '0 0 16px', fontSize: '0.875rem' }}>
                  <Link to="/estudio/equipe" style={{ fontWeight: 600 }}>Equipe, @usuário e canais agora ficam no Estúdio →</Link>
                </p>
              )}

              <div style={{ marginTop: currentUser ? 20 : 0 }}>
                {/* Abas principais: Relatos / Propostas */}
                <ProfileTabBar
                  tabs={view.tabs}
                  value={activeTab}
                  onChange={setActiveTab}
                  labels={{ reports: 'Relatos recebidos', debates: debates?.meta.total ? `Debates (${debates.meta.total})` : 'Debates' }}
                />

                {/* ── Aba Publicações ── */}
                {activeTab === 'posts' && <ProfileOrgPosts orgId={politician.id} />}

                {/* ── Aba Relatos ── */}
                {activeTab === 'reports' && (
                  <>
                    <SectionHeader>
                      <SectionTitle>Relatos direcionados</SectionTitle>
                      <StatusTabs>
                        {STATUS_TABS.map((t) => (
                          <StatusTab
                            key={t.value}
                            $active={statusFilter === t.value}
                            onClick={() => handleTabChange(t.value)}
                          >
                            {t.label}
                          </StatusTab>
                        ))}
                      </StatusTabs>
                    </SectionHeader>

                    <FilterRow>
                      {PERIOD_OPTIONS.map((p) => (
                        <PeriodTab
                          key={p.days}
                          $active={periodDays === p.days}
                          onClick={() => handlePeriodChange(p.days)}
                        >
                          {p.label}
                        </PeriodTab>
                      ))}
                    </FilterRow>

                    {loadingReports ? (
                      <ReportList>
                        {[1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 120 }} />)}
                      </ReportList>
                    ) : reportsError ? (
                      <ProfileLoadError list error={reportsErr} onRetry={() => { void refetchReports() }} />
                    ) : reports && reports.data.length > 0 ? (
                      <>
                        <ReportList>
                          {reports.data.map((r) => {
                            const location = [r.city, r.state].filter(Boolean).join(', ')
                            return (
                              <ReportCard key={r.id} to={`/relatos/${r.id}`}>
                                <RHeader>
                                  <RBadges>
                                    <CategoryBadge category={r.category} />
                                    <StatusBadge status={r.status} />
                                  </RBadges>
                                  {location && <RLocation>{location}</RLocation>}
                                </RHeader>
                                <RTitle>{r.title}</RTitle>
                                <PressureBar score={r.pressureScore} />
                                <RFooter>
                                  <RStat>▲ {r._count.votes}</RStat>
                                  <Dot>·</Dot>
                                  <RStat>💬 {r._count.comments}</RStat>
                                  <RAgo>{timeAgo(r.createdAt)}</RAgo>
                                </RFooter>
                              </ReportCard>
                            )
                          })}
                        </ReportList>
                        {reports.meta.totalPages > 1 && (
                          <Pagination>
                            <PageBtn disabled={page === 1} onClick={() => setPage((p) => p - 1)}>←</PageBtn>
                            {Array.from({ length: reports.meta.totalPages }, (_, i) => i + 1).map((p) => (
                              <PageBtn key={p} $active={p === page} onClick={() => setPage(p)}>{p}</PageBtn>
                            ))}
                            <PageBtn disabled={page === reports.meta.totalPages} onClick={() => setPage((p) => p + 1)}>→</PageBtn>
                          </Pagination>
                        )}
                      </>
                    ) : (
                      <Empty>
                        {statusFilter
                          ? 'Nenhum relato com este status.'
                          : 'Nenhum relato direcionado a este político ainda.'}
                      </Empty>
                    )}
                  </>
                )}

                {/* ── Aba Propostas ── */}
                {activeTab === 'propostas' && (
                  <>
                    <SectionHeader>
                      <SectionTitle>Propostas</SectionTitle>
                      <StatusTabs>
                        {PROPOSTA_STATUS_TABS.map((t) => (
                          <StatusTab
                            key={t.value}
                            $active={propostaStatusFilter === t.value}
                            onClick={() => handlePropostaTabChange(t.value)}
                          >
                            {t.label}
                          </StatusTab>
                        ))}
                      </StatusTabs>
                    </SectionHeader>

                    {loadingPropostas ? (
                      <ReportList>
                        {[1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 110 }} />)}
                      </ReportList>
                    ) : propostas && propostas.data.length > 0 ? (
                      <>
                        <ReportList>
                          {propostas.data.map((p: PublicProposta) => (
                            <PropostaCard key={p.id} to={`/propostas/${p.id}`}>
                              <PCardBadges>
                                <PropostaStatusBadge status={p.status} />
                              </PCardBadges>
                              <PCardTitle>{p.titulo}</PCardTitle>
                              <PCardFooter>
                                <PCardStat>▲ {p.totalApoios}</PCardStat>
                                <Dot>·</Dot>
                                <PCardStat>▼ {p.totalRejeicoes}</PCardStat>
                                <PCardDate>{timeAgo(p.createdAt)}</PCardDate>
                              </PCardFooter>
                            </PropostaCard>
                          ))}
                        </ReportList>
                        {propostas.meta.totalPages > 1 && (
                          <Pagination>
                            <PageBtn disabled={propostaPage === 1} onClick={() => setPropostaPage(p => p - 1)}>←</PageBtn>
                            {Array.from({ length: propostas.meta.totalPages }, (_, i) => i + 1).map((p) => (
                              <PageBtn key={p} $active={p === propostaPage} onClick={() => setPropostaPage(p)}>{p}</PageBtn>
                            ))}
                            <PageBtn disabled={propostaPage === propostas.meta.totalPages} onClick={() => setPropostaPage(p => p + 1)}>→</PageBtn>
                          </Pagination>
                        )}
                      </>
                    ) : (
                      <Empty>
                        {propostaStatusFilter
                          ? 'Nenhuma proposta com este status.'
                          : 'Nenhuma proposta publicada ainda.'}
                      </Empty>
                    )}
                  </>
                )}

                {/* ── Aba Debates ── */}
                {activeTab === 'debates' && (
                  <>
                    {!debates?.data.length ? (
                      <div style={{ textAlign: 'center', padding: '40px 0', color: t.colors.muted, fontSize: '0.9375rem' }}>
                        Nenhum debate registrado ainda.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 14 }}>
                        {debates.data.map((d) => (
                          <Link
                            key={d.id}
                            to={`/debates/${d.id}`}
                            style={{ textDecoration: 'none' }}
                          >
                            <div style={{
                              background: t.colors.white,
                              border: `1px solid ${t.colors.border}`,
                              borderRadius: 10,
                              padding: '14px 18px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 12,
                            }}>
                              <div>
                                <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: t.colors.text, marginBottom: 4 }}>
                                  {d.title}
                                </p>
                                <p style={{ fontSize: '0.8125rem', color: t.colors.muted }}>
                                  {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(d.scheduledFor))}
                                  {' · '}
                                  {d.participants.filter((p) => p.inviteStatus === 'CONFIRMED').map((p) => p.politician.name).join(' vs ')}
                                </p>
                              </div>
                              <span style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '3px 10px',
                                borderRadius: 999,
                                background: d.status === 'LIVE' ? t.colors.action + '18' : t.colors.primaryText + '14',
                                color: d.status === 'LIVE' ? t.colors.action : t.colors.primaryText,
                                whiteSpace: 'nowrap',
                              }}>
                                {d.status === 'LIVE' ? '🔴 Ao Vivo' : d.status === 'SCHEDULED' ? 'Agendado' : 'Encerrado'}
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </MainCol>

            {/* Sidebar */}
            <SideCol>
              {/* Partido */}
              <SideCard>
                <SideTitle>Partido</SideTitle>
                <PartyCard>
                  <PartyLogo $src={politician.party.logoUrl} />
                  <PartyInfo>
                    <PartyAbbr>{politician.party.abbreviation}</PartyAbbr>
                    <PartyName>{politician.party.name}</PartyName>
                    <PartyNumber>Número eleitoral: {politician.party.number}</PartyNumber>
                  </PartyInfo>
                </PartyCard>
              </SideCard>

              {/* Volume mensal */}
              {politician.monthlyVolume && politician.monthlyVolume.length > 0 && (
                <SideCard>
                  <SideTitle>Volume mensal</SideTitle>
                  <VolumeChart data={politician.monthlyVolume} />
                </SideCard>
              )}

              {/* Categorias mais reclamadas */}
              {topCategories.length > 0 && (
                <SideCard>
                  <SideTitle>Mais reclamados</SideTitle>
                  <CatRow>
                    {topCategories.map((c) => (
                      <CatItem key={c.category}>
                        <CatLabel>
                          <CatName>{CAT_LABELS[c.category] ?? c.category}</CatName>
                          <CatCount>{c.count}</CatCount>
                        </CatLabel>
                        <CatBar $pct={(c.count / maxCatCount) * 100} />
                      </CatItem>
                    ))}
                  </CatRow>
                </SideCard>
              )}
            </SideCol>
          </TwoCol>
        )}
      </Content>
    </Page>
  )
}

