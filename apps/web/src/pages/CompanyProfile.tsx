import { useState } from 'react'
import styled, { useTheme } from 'styled-components'
import { useParams, Link } from 'react-router-dom'
import { Navbar } from '../components/layout/Navbar'
import { CategoryBadge, StatusBadge } from '../components/ui/Badge'
import { PressureBar } from '../components/ui/PressureBar'
import { useCompany, useCompanyReports } from '../hooks/useCompanies'
import { useProfileView } from '../hooks/useProfileView'
import { ProfileLoadError } from '../components/profile/ProfileLoadError'
import { ProfileOrgPosts } from '../components/profile/ProfileOrgPosts'
import { ProfileTabBar } from '../components/profile/ProfileTabBar'
import { FollowButton, FollowersCount } from '../components/profile/FollowBits'
import { ProfileLinkBtn } from '../components/profile/profile-actions'
import { COVER_UPLOAD, CoverEditButton, ProfileImageDialog, photoUploadPath, useSaveProfileImage, type ImageKind } from '../components/profile/ProfileImageDialog'
import { useAuthStore } from '../store/auth.store'
import { PageMessageButton } from '../components/page-inbox/PageMessageButton'
import { HandleLine } from '../components/page-inbox/PageInboxUi'
import { OrgContextPrompt } from '../components/ui/OrgContextPrompt'
import { PROFILE_ACTION_COPY } from '@votz/shared-types'
import { VolumeChart } from '../components/profile/VolumeChart'
import { MetricsBar } from '../components/profile/MetricsBar'
import { TrustBadge } from '../components/profile/TrustBadge'
import {
  COMPANY_SECTOR_LABELS as SECTOR_LABELS,
  COMPANY_SIZE_LABELS as SIZE_LABELS,
  ORG_PROFILE_COPY,
  ORG_REPORT_STATUS_FILTERS as STATUS_TABS,
  REPORT_PERIOD_FILTERS as PERIOD_OPTIONS,
  ReportStatus,
  type ProfileTab,
  formatCnpj,
  periodToFrom,
  getCategoryLabel,
  votzScoreText,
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

const StatsCard = styled.section`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 18px 20px;
  margin-bottom: 20px;

  @media (max-width: 480px) { padding: 16px 14px; }
`

const StatsTitle = styled.h2`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  color: ${({ theme }) => theme.colors.text};
  margin: 0 0 2px;
`

const StatsSub = styled.p`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  margin: 0 0 12px;
`

// ── Header ──────────────────────────────────────────────────────────────────

const HeaderCard = styled.div<{ $cover?: string | null }>`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 28px;
  margin-bottom: 20px;
`

const HeaderTop = styled.div`
  display: flex;
  gap: 18px;
  align-items: flex-start;
  margin-bottom: 20px;
`

const LogoWrapper = styled.div`
  position: relative;
  width: 72px;
  height: 72px;
  flex-shrink: 0;
`

const Logo = styled.div<{ $src: string | null }>`
  width: 72px;
  height: 72px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ $src, theme }) =>
    $src ? `url(${$src}) center/cover` : theme.colors.primary + '14'};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primaryText};
  border: 1px solid ${({ theme }) => theme.colors.border};
`

const LogoOverlay = styled.button`
  position: absolute;
  inset: 0;
  border-radius: ${({ theme }) => theme.radii.md};
  background: rgba(0, 0, 0, 0.55);
  color: ${({ theme }) => theme.colors.onAccent};
  font-size: 0.6875rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.15s;
  ${LogoWrapper}:hover & { opacity: 1; }
`

const HeaderInfo = styled.div` flex: 1; `

const CompanyName = styled.h1`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes['2xl']};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 2px;
`

const TradeName = styled.p`
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 8px;
`

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
`

const Tag = styled.span<{ $variant?: 'verified' | 'cnpj' | 'plan' }>`
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  padding: 2px 9px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ $variant, theme }) =>
    $variant === 'verified' ? theme.colors.positive + '18' :
    $variant === 'cnpj' ? theme.colors.neutral :
    $variant === 'plan' ? theme.colors.warning + '18' :
    theme.colors.primaryText + '14'};
  color: ${({ $variant, theme }) =>
    $variant === 'verified' ? theme.colors.positive :
    $variant === 'cnpj' ? theme.colors.muted :
    $variant === 'plan' ? theme.colors.warning :
    theme.colors.primaryText};
  ${({ $variant }) => $variant === 'cnpj' && 'font-family: "JetBrains Mono", monospace;'}
  text-transform: ${({ $variant }) => $variant === 'cnpj' ? 'none' : 'uppercase'};
  letter-spacing: ${({ $variant }) => $variant === 'cnpj' ? '0' : '0.04em'};
`

const Website = styled.a`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.primaryText};
  &:hover { text-decoration: underline; }
`

const CtaRow = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 16px;
  flex-wrap: wrap;
`

const ReportCta = ProfileLinkBtn

// ── Stats row ────────────────────────────────────────────────────────────────

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  @media (max-width: 480px) { grid-template-columns: repeat(2, 1fr); }
`

const StatBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.neutral};
`

const StatValue = styled.span<{ $color?: string }>`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 1.25rem;
  line-height: 1.2;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ $color, theme }) => $color ?? theme.colors.text};
`

const StatLabel = styled.span`
  font-size: 0.6875rem;
  color: ${({ theme }) => theme.colors.muted};
  text-transform: uppercase;
  letter-spacing: 0.05em;
`

const MiniBar = styled.div<{ $pct: number; $color: string }>`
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

// ── Branches ──────────────────────────────────────────────────────────────────

const BranchGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  @media (max-width: 480px) { grid-template-columns: 1fr; }
`

const BranchItem = styled.div`
  padding: 8px 12px;
  background: ${({ theme }) => theme.colors.neutral};
  border-radius: ${({ theme }) => theme.radii.md};
`

const BranchName = styled.p`
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 2px;
`

const BranchLoc = styled.p`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.muted};
`

// ── Sidebar cards ────────────────────────────────────────────────────────────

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

const ScoreCircle = styled.div<{ $score: number }>`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: conic-gradient(
    ${({ $score, theme }) =>
      $score >= 70 ? theme.colors.positive :
      $score >= 40 ? theme.colors.warning :
      theme.colors.action} ${({ $score }) => $score * 3.6}deg,
    ${({ theme }) => theme.colors.border} 0
  );
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 8px;
  position: relative;
  &::after {
    content: '';
    position: absolute;
    width: 58px;
    height: 58px;
    background: ${({ theme }) => theme.colors.white};
    border-radius: 50%;
  }
`

const ScoreInner = styled.div`
  position: relative;
  z-index: 1;
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 1.25rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  text-align: center;
`

const ScoreDesc = styled.p`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  text-align: center;
  line-height: 1.4;
`

const CatRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`

const CatItem = styled.div``

const CatLabel = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
`

const CatName = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.text};
`

const CatCount = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  font-family: ${({ theme }) => theme.fonts.mono};
`

const CatBar = styled.div<{ $pct: number }>`
  height: 5px;
  border-radius: 3px;
  background: ${({ theme }) => theme.colors.border};
  overflow: hidden;
  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${({ $pct }) => $pct}%;
    background: ${({ theme }) => theme.colors.primaryText};
    border-radius: 3px;
    transition: width 0.5s ease;
  }
`

// ── Reports section ──────────────────────────────────────────────────────────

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

const StatusTabs = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
`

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
  &:hover {
    border-color: ${({ theme }) => theme.colors.primaryText};
    color: ${({ $active, theme }) => $active ? theme.colors.onAccent : theme.colors.primaryText};
  }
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
  &:hover {
    border-color: ${({ theme }) => theme.colors.borderStrong};
    box-shadow: ${({ theme }) => theme.shadows.md};
    transform: translateY(-1px);
  }
`

const RHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
`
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

const Pagination = styled.div`
  display: flex; align-items: center; justify-content: center; gap: 8px; margin-top: 20px;
`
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

// ── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (d === 0) return 'hoje'
  if (d === 1) return 'ontem'
  if (d < 30) return `${d}d`
  return `${Math.floor(d / 30)}m`
}






// ── Componente ───────────────────────────────────────────────────────────────

export function CompanyProfile() {
  const t = useTheme()
  const { id } = useParams<{ id: string }>()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const { user: currentUser } = useAuthStore()
  const [activeTab, setActiveTab] = useState<ProfileTab>('reports')
  const [periodDays, setPeriodDays] = useState(0)
  const { data: company, isLoading, isError, error, refetch } = useCompany(id!)
  const view = useProfileView({ kind: 'companies', id: id!, verified: company?.verified })
  const canEdit = view.isManager
  const { data: reports, isLoading: loadingReports, isError: reportsError, error: reportsErr, refetch: refetchReports } = useCompanyReports(
    id!, page, statusFilter || undefined, periodToFrom(periodDays),
  )

  const [imageDialog, setImageDialog] = useState<ImageKind | null>(null)
  const saveImage = useSaveProfileImage('companies', id!, ['company', id])

  const stats = company?.stats
  const resolutionRate = stats && stats.total > 0
    ? Math.round((stats.resolved / stats.total) * 100) : 0
  const openCount = stats?.byStatus?.[ReportStatus.OPEN] ?? 0
  const inProgressCount = stats?.byStatus?.[ReportStatus.IN_PROGRESS] ?? 0

  const topCategories: CategoryStat[] = stats?.byCategory?.slice(0, 5) ?? []
  const maxCatCount = topCategories[0]?.count ?? 1

  function handleTabChange(value: string) {
    setStatusFilter(value)
    setPage(1)
  }

  function handlePeriodChange(days: number) {
    setPeriodDays(days)
    setPage(1)
  }

  return (
    <Page>
      <Navbar />
      {imageDialog && company && (
        <ProfileImageDialog
          kind={imageDialog}
          title={imageDialog === 'cover' ? 'capa' : 'logomarca'}
          currentUrl={imageDialog === 'cover' ? company.coverUrl ?? null : company.logoUrl}
          uploadPath={imageDialog === 'cover' ? COVER_UPLOAD : photoUploadPath('companies')}
          round={false}
          onSave={(url) => saveImage(imageDialog, url)}
          onClose={() => setImageDialog(null)}
        />
      )}
      <Content>
        <BackLink to="/">← Início</BackLink>

        {isLoading ? (
          <HeaderCard>
            <div style={{ display: 'flex', gap: 18, marginBottom: 20 }}>
              <Skeleton style={{ width: 72, height: 72, borderRadius: 8 }} />
              <div style={{ flex: 1 }}>
                <Skeleton style={{ width: '55%', height: 28, marginBottom: 8 }} />
                <Skeleton style={{ width: '30%', height: 18 }} />
              </div>
            </div>
            <Skeleton style={{ height: 60 }} />
          </HeaderCard>
        ) : company ? (
          <>
          <HeaderCard $cover={company.coverUrl}>
            {canEdit && <CoverEditButton onClick={() => setImageDialog('cover')} />}
            <HeaderTop>
              <LogoWrapper>
                <Logo $src={company.logoUrl}>
                  {!company.logoUrl && company.tradeName.charAt(0)}
                </Logo>
                {canEdit && (
                  <LogoOverlay
                    type="button"
                    onClick={() => setImageDialog('photo')}
                    title="Alterar logomarca (ideal 400 × 400 px)"
                  >
                    Alterar
                  </LogoOverlay>
                )}
              </LogoWrapper>

              <HeaderInfo>
                <CompanyName>{company.tradeName}</CompanyName>
                <HandleLine username={(company as { username?: string | null }).username} />
                <FollowersCount count={company.followersCount} />
                {company.tradeName !== company.legalName && (
                  <TradeName>{company.legalName}</TradeName>
                )}
                <MetaRow>
                  <Tag>{SECTOR_LABELS[company.sector] ?? company.sector}</Tag>
                  <Tag>{SIZE_LABELS[company.size] ?? company.size}</Tag>
                  {company.verified && <Tag $variant="verified">✓ Verificada</Tag>}
                  {company.plan !== 'STARTER' && <Tag $variant="plan">{company.plan}</Tag>}
                  <Tag $variant="cnpj">{formatCnpj(company.cnpj)}</Tag>
                  {company.metrics && (
                    <TrustBadge
                      classification={company.metrics.classification}
                      trustBadge={company.metrics.trustBadge}
                    />
                  )}
                </MetaRow>
                {company.website && (
                  <MetaRow>
                    <Website href={company.website} target="_blank" rel="noopener noreferrer">
                      {company.website.replace(/^https?:\/\//, '')}
                    </Website>
                  </MetaRow>
                )}
                <CtaRow>
                  {view.showFollow && <FollowButton targetType="COMPANY" targetId={company.id} />}
                  <ReportCta to={`/novo?recipientType=COMPANY&recipientId=${company.id}&recipientName=${encodeURIComponent(company.tradeName)}`}>
                    {PROFILE_ACTION_COPY.report}
                  </ReportCta>
                  {view.showMessage && <PageMessageButton orgType="COMPANY" orgId={company.id} />}
                  {view.showEdit && (
                    <ReportCta to={`/empresa/${company.id}/editar`} $variant="outline">
                      {PROFILE_ACTION_COPY.edit}
                    </ReportCta>
                  )}
                </CtaRow>
                {view.showSwitchPrompt && (
                  <OrgContextPrompt orgName={company.tradeName} kind="companies" />
                )}
              </HeaderInfo>
            </HeaderTop>
          </HeaderCard>

          <StatsCard>
            <StatsTitle>{ORG_PROFILE_COPY.performanceTitle}</StatsTitle>
            <StatsSub>{ORG_PROFILE_COPY.performanceSubtitle(company.tradeName)}</StatsSub>
            <StatsRow>
              <StatBox>
                <StatValue>{stats?.total ?? 0}</StatValue>
                <StatLabel>Total de relatos</StatLabel>
              </StatBox>
              <StatBox>
                <StatValue $color={t.colors.action}>{openCount}</StatValue>
                <StatLabel>Em aberto</StatLabel>
                <MiniBar $pct={stats?.total ? (openCount / stats.total) * 100 : 0} $color={t.colors.action} />
              </StatBox>
              <StatBox>
                <StatValue $color={t.colors.info}>{inProgressCount}</StatValue>
                <StatLabel>Em andamento</StatLabel>
                <MiniBar $pct={stats?.total ? (inProgressCount / stats.total) * 100 : 0} $color={t.colors.info} />
              </StatBox>
              <StatBox>
                <StatValue $color={t.colors.positive}>{stats?.resolved ?? 0}</StatValue>
                <StatLabel>Resolvidos ({resolutionRate}%)</StatLabel>
                <MiniBar $pct={resolutionRate} $color={t.colors.positive} />
              </StatBox>
            </StatsRow>

            {company.metrics && <MetricsBar metrics={company.metrics} />}
          </StatsCard>
          </>
        ) : (
          <ProfileLoadError kind="companies" error={isError ? error : { response: { status: 404 } }} onRetry={() => { void refetch() }} />
        )}

        {company && (
          <TwoCol>
            <MainCol>
              {currentUser && canEdit && (
                <p style={{ margin: '0 0 16px', fontSize: '0.875rem' }}>
                  <Link to="/estudio/equipe" style={{ fontWeight: 600 }}>Equipe, @usuário e canais agora ficam no Estúdio →</Link>
                </p>
              )}

              {company.branches.length > 0 && (
                <div style={{ marginTop: currentUser ? 20 : 0, marginBottom: 20 }}>
                  <SectionTitle style={{ marginBottom: 12 }}>{ORG_PROFILE_COPY.branchesTitle}</SectionTitle>
                  <BranchGrid>
                    {company.branches.map((b) => (
                      <BranchItem key={b.id}>
                        <BranchName>{b.name}</BranchName>
                        <BranchLoc>{[b.city, b.state].filter(Boolean).join(', ')}</BranchLoc>
                      </BranchItem>
                    ))}
                  </BranchGrid>
                </div>
              )}

              <div style={{ marginTop: company.branches.length === 0 && currentUser ? 20 : 0 }}>
                <ProfileTabBar tabs={view.tabs} value={activeTab} onChange={setActiveTab} labels={{ reports: 'Relatos recebidos' }} />
                {activeTab === 'posts' && <ProfileOrgPosts orgId={company.id} />}
                {activeTab === 'reports' && (<>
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
                  <Empty>{ORG_PROFILE_COPY.emptyReports('companies', !!statusFilter || !!periodDays)}</Empty>
                )}
                </>)}
              </div>
            </MainCol>

            <SideCol>
              <SideCard>
                <SideTitle>{ORG_PROFILE_COPY.scoreTitle}</SideTitle>
                <ScoreCircle $score={company.votzScore}>
                  <ScoreInner>{Math.round(company.votzScore)}</ScoreInner>
                </ScoreCircle>
                <ScoreDesc>{votzScoreText('companies', company.votzScore)}</ScoreDesc>
              </SideCard>

              {company.monthlyVolume && company.monthlyVolume.length > 0 && (
                <SideCard>
                  <SideTitle>{ORG_PROFILE_COPY.volumeTitle}</SideTitle>
                  <VolumeChart data={company.monthlyVolume} />
                </SideCard>
              )}

              {topCategories.length > 0 && (
                <SideCard>
                  <SideTitle>{ORG_PROFILE_COPY.topCategoriesTitle}</SideTitle>
                  <CatRow>
                    {topCategories.map((c) => (
                      <CatItem key={c.category}>
                        <CatLabel>
                          <CatName>{getCategoryLabel(c.category)}</CatName>
                          <CatCount>{c.count}</CatCount>
                        </CatLabel>
                        <CatBar $pct={(c.count / maxCatCount) * 100} />
                      </CatItem>
                    ))}
                  </CatRow>
                </SideCard>
              )}

              <SideCard>
                <SideTitle>{ORG_PROFILE_COPY.companySlaTitle}</SideTitle>
                <p style={{ fontSize: '0.875rem', color: 'inherit' }}>
                  Prazo máximo: <strong>{company.slaHours}h</strong>
                </p>
              </SideCard>
            </SideCol>
          </TwoCol>
        )}
      </Content>
    </Page>
  )
}
