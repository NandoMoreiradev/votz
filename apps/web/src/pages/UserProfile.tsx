import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useConversationAction } from '../hooks/useConversations'
import { useProfileView } from '../hooks/useProfileView'
import { Navbar } from '../components/layout/Navbar'
import { InviteVotzModal } from '../components/ui/InviteVotzModal'
import { CategoryBadge, StatusBadge } from '../components/ui/Badge'
import { PressureBar } from '../components/ui/PressureBar'
import { PostCard } from '../components/posts/PostCard'
import { socialCover, socialRow, socialTab } from '../components/ui/social'
import { useUser, useUserReports } from '../hooks/useUser'
import { usePostsFeed } from '../hooks/usePosts'
import { useIsFollowingTarget, useToggleFollowTarget } from '../hooks/useFollow'
import { COVER_UPLOAD, CoverEditButton, ProfileImageDialog, photoUploadPath, useSaveProfileImage, type ImageKind } from '../components/profile/ProfileImageDialog'
import { useAuthStore } from '../store/auth.store'
import { UserType } from '@votz/shared-types'

// ── Layout ────────────────────────────────────────────────────────────────────

const Page = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.neutral};
`

const Content = styled.div`
  max-width: 1480px;
  margin: 0 auto;
  padding: 24px 32px 64px;

  @media (max-width: 720px) { padding: 16px 16px 48px; }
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

// ── Perfil ─────────────────────────────────────────────────────────────────

const ProfileCard = styled.div<{ $cover?: string | null }>`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  padding: 20px;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  ${socialCover}
`

const Avatar = styled.div<{ $src: string | null }>`
  margin-top: -62px;
  border: 4px solid ${({ theme }) => theme.colors.white};
  box-sizing: content-box;
  width: 88px;
  height: 88px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ $src, theme }) =>
    $src ? `url(${$src}) center/cover` : theme.colors.primary};
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ${({ theme }) => theme.fonts.heading};
  font-weight: 700;
  font-size: 2rem;
  color: ${({ theme }) => theme.colors.onAccent};
`

const ProfileInfo = styled.div`
  flex: 1;
  width: 100%;
  min-width: 0;
`

const ProfileTopRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`

const FollowBtn = styled.button<{ $following?: boolean }>`
  padding: 7px 16px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ $following, theme }) => ($following ? theme.colors.border : theme.colors.primary)};
  background: ${({ $following, theme }) => ($following ? theme.colors.white : theme.colors.text)};
  color: ${({ $following, theme }) => ($following ? theme.colors.text : theme.colors.white)};
  font-size: 0.8125rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;
  transition: opacity 0.15s;
  &:hover:not(:disabled) { opacity: 0.88; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`

const EditProfileLink = styled(Link)`
  padding: 7px 14px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.8125rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  &:hover { border-color: ${({ theme }) => theme.colors.primaryText}; }
`

const TabsBar = styled.div`
  display: flex;
  align-items: center;
  background: ${({ theme }) => theme.colors.white};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const TabBtn = styled.button<{ $active: boolean }>`
  ${socialTab}
`

const ProfileName = styled.h1`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes['2xl']};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 4px;
`

const ProfileHandle = styled.div`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 8px;
`

const ProfileMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
`

const TypeBadge = styled.span`
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  padding: 2px 8px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onAccent};
  text-transform: uppercase;
  letter-spacing: 0.05em;
`

const VerifiedBadge = styled.span`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.positive};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
`

const Bio = styled.p`
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.colors.muted};
  line-height: 1.6;
  margin-bottom: 16px;
`

const StatsRow = styled.div`
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
`

const Stat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`

const StatValue = styled.span`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: ${({ theme }) => theme.fontSizes.xl};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
`

const StatLabel = styled.span`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.muted};
  text-transform: uppercase;
  letter-spacing: 0.04em;
`

// ── Relatos ────────────────────────────────────────────────────────────────

const SectionTitle = styled.h2`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 16px;
`

const ReportList = styled.div`
  display: flex;
  flex-direction: column;
`

const ReportCard = styled(Link)`
  ${socialRow}
  display: block;
`

const ReportHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
`

const ReportBadges = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
`

const ReportLocation = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  flex-shrink: 0;
`

const ReportTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text};
  line-height: 1.3;
  margin-bottom: 14px;
`

const ReportFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 12px;
`

const FooterStat = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
  font-family: ${({ theme }) => theme.fonts.mono};
`

const Dot = styled.span`
  color: ${({ theme }) => theme.colors.border};
`

const InstitutionalLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding: 7px 14px;
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ theme }) => theme.colors.primaryText};
  font-size: 0.875rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primaryText};
  transition: all 0.15s;
  width: fit-content;
  &:hover {
    background: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.onAccent};
  }
`

const ReportAgo = styled.span`
  margin-left: auto;
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
`

// ── Paginação ──────────────────────────────────────────────────────────────

const Pagination = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
`

const PageButton = styled.button<{ $active?: boolean }>`
  min-width: 36px;
  height: 36px;
  padding: 0 10px;
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.border)};
  background: ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.white)};
  color: ${({ theme, $active }) => ($active ? theme.colors.onAccent : theme.colors.text)};
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;
  transition: all 0.15s;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  &:not(:disabled):hover {
    background: ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.surfaceHover)};
  }
`

// ── Estado vazio / loading ─────────────────────────────────────────────────

const Empty = styled.p`
  text-align: center;
  color: ${({ theme }) => theme.colors.muted};
  padding: 40px 0;
`

const Skeleton = styled.div`
  background: ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  animation: pulse 1.4s ease-in-out infinite;

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.4; }
  }
`

// ── Helpers ────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86_400_000)
  if (days === 0) return 'hoje'
  if (days === 1) return 'ontem'
  if (days < 7) return `${days}d`
  if (days < 30) return `${Math.floor(days / 7)}sem`
  return `${Math.floor(days / 30)}m`
}

const USER_TYPE_LABELS: Record<UserType, string> = {
  CITIZEN: 'Cidadão',
  ENTITY: 'Entidade',
  POLITICIAN: 'Político',
  COMPANY: 'Empresa',
  PRESS: 'Imprensa',
  NGO: 'ONG',
  RESEARCHER: 'Pesquisador',
  MODERATOR: 'Moderador',
  ADMIN: 'Admin',
}

// ── Componente ─────────────────────────────────────────────────────────────

function apiErrorMessage(error: unknown) {
  const text = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message
  return Array.isArray(text)
    ? text.join('. ')
    : text || 'Não foi possível enviar o pedido. Tente de novo.'
}

export function UserProfile() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user: authUser } = useAuthStore()
  const startChat = useConversationAction()
  const [tab, setTab] = useState<'publicacoes' | 'relatos'>('publicacoes')
  const [page, setPage] = useState(1)
  const [postPage, setPostPage] = useState(1)
  const [showInviteModal, setShowInviteModal] = useState(false)

  const { data: user, isLoading: loadingUser } = useUser(id!)
  const { data: reports, isLoading: loadingReports } = useUserReports(id!, page)
  const { data: postsData, isLoading: loadingPosts } = usePostsFeed({
    profileUserId: id,
    page: postPage,
    sort: 'recent',
    limit: 20,
    enabled: !!id && tab === 'publicacoes',
  })
  const { data: followState } = useIsFollowingTarget('USER', id)
  useEffect(() => { setPostPage(1); setPage(1) }, [id])
  useEffect(() => {
    if (postsData && postPage > postsData.meta.totalPages) setPostPage(Math.max(1, postsData.meta.totalPages))
  }, [postsData, postPage])
  const toggleFollow = useToggleFollowTarget('USER', id)
  const [imageDialog, setImageDialog] = useState<ImageKind | null>(null)
  const saveImage = useSaveProfileImage('users', id ?? '', ['user', id])

  const view = useProfileView({ kind: 'users', id: id ?? '' })
  const isOwnProfile = view.isManager
  const isFollowing = followState?.following ?? false

  return (
    <Page>
      <Navbar />
      {imageDialog && user && (
        <ProfileImageDialog
          kind={imageDialog}
          title={imageDialog === 'cover' ? 'capa' : 'foto de perfil'}
          currentUrl={imageDialog === 'cover' ? user.coverUrl ?? null : user.avatarUrl}
          uploadPath={imageDialog === 'cover' ? COVER_UPLOAD : photoUploadPath('users')}
          onSave={(url) => saveImage(imageDialog, url)}
          onClose={() => setImageDialog(null)}
        />
      )}
      <Content>
        <BackLink to="/">← Início</BackLink>

        {loadingUser ? (
          <ProfileCard>
            <Skeleton style={{ width: 88, height: 88, borderRadius: '9999px' }} />
            <ProfileInfo>
              <Skeleton style={{ width: 200, height: 28, marginBottom: 8 }} />
              <Skeleton style={{ width: 120, height: 18, marginBottom: 12 }} />
              <Skeleton style={{ width: '80%', height: 16 }} />
            </ProfileInfo>
          </ProfileCard>
        ) : user ? (
          <ProfileCard $cover={user.coverUrl}>
            {isOwnProfile && <CoverEditButton onClick={() => setImageDialog('cover')} onPhoto={() => setImageDialog('photo')} />}
            <Avatar $src={user.avatarUrl}>
              {!user.avatarUrl && user.name.charAt(0).toUpperCase()}
            </Avatar>
            <ProfileInfo>
              <ProfileTopRow>
                <div>
                  <ProfileName>{user.name}</ProfileName>
                  {user.username && <ProfileHandle>@{user.username}</ProfileHandle>}
                  <ProfileMeta>
                    <TypeBadge>{USER_TYPE_LABELS[user.type] ?? user.type}</TypeBadge>
                    {user.verified && <VerifiedBadge>✓ Verificado</VerifiedBadge>}
                  </ProfileMeta>
                </div>
                {isOwnProfile ? (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <EditProfileLink to="/meu-perfil">Editar perfil</EditProfileLink>
                    <FollowBtn
                      type="button"
                      $following={false}
                      onClick={() => setShowInviteModal(true)}
                    >
                      Convidar pessoas
                    </FollowBtn>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {view.showMessage && (
                      <FollowBtn
                        type="button"
                        $following={false}
                        disabled={startChat.isPending}
                        onClick={() => {
                          if (!id) return
                          startChat.mutate(
                            { path: '/direct', body: { targetUserId: id } },
                            { onSuccess: (conversation) => navigate(`/conversas/${conversation.id}`) },
                          )
                        }}
                      >
                        Enviar mensagem
                      </FollowBtn>
                    )}
                    <FollowBtn
                      type="button"
                      $following={isFollowing}
                      disabled={toggleFollow.isPending}
                      onClick={() => (authUser ? toggleFollow.mutate() : navigate('/entrar'))}
                    >
                      {isFollowing ? 'Seguindo' : '+ Seguir'}
                    </FollowBtn>
                  </div>
                )}
              </ProfileTopRow>
              {startChat.isError && (
                <p role="alert" style={{ margin: '8px 0 0', fontSize: 13 }}>
                  {apiErrorMessage(startChat.error)}
                </p>
              )}
              {user.bio && <Bio>{user.bio}</Bio>}
              <StatsRow>
                <Stat>
                  <StatValue>{(user.followersCount ?? 0).toLocaleString('pt-BR')}</StatValue>
                  <StatLabel>{user.followersCount === 1 ? 'Seguidor' : 'Seguidores'}</StatLabel>
                </Stat>
                <Stat>
                  <StatValue>{user._count.reports}</StatValue>
                  <StatLabel>Relatos</StatLabel>
                </Stat>
                <Stat>
                  <StatValue>{user._count.votes}</StatValue>
                  <StatLabel>Apoios</StatLabel>
                </Stat>
                <Stat>
                  <StatValue>{Math.round(user.reputation)}</StatValue>
                  <StatLabel>Reputação</StatLabel>
                </Stat>
              </StatsRow>

            </ProfileInfo>
          </ProfileCard>
        ) : (
          <Empty>Usuário não encontrado.</Empty>
        )}

        <TabsBar role="tablist" aria-label="Conteúdo do perfil">
          <TabBtn
            type="button"
            role="tab"
            aria-selected={tab === 'publicacoes'}
            $active={tab === 'publicacoes'}
            onClick={() => setTab('publicacoes')}
          >
            Publicações{postsData ? ` (${postsData.meta.total})` : ''}
          </TabBtn>
          <TabBtn
            type="button"
            role="tab"
            aria-selected={tab === 'relatos'}
            $active={tab === 'relatos'}
            onClick={() => setTab('relatos')}
          >
            Relatos públicos{reports ? ` (${reports.meta.total})` : ''}
          </TabBtn>
        </TabsBar>

        {tab === 'publicacoes' ? (
          loadingPosts ? (
            <ReportList>
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} style={{ height: 130 }} />
              ))}
            </ReportList>
          ) : postsData && postsData.data.length > 0 ? (
            <>
            <ReportList>
              {postsData.data.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </ReportList>
            {postsData.meta.totalPages > 1 && <Pagination>
              <PageButton aria-label="Publicações anteriores" disabled={postPage <= 1} onClick={() => setPostPage((p) => p - 1)}>←</PageButton>
              <span>{postPage} de {postsData.meta.totalPages}</span>
              <PageButton aria-label="Próximas publicações" disabled={postPage >= postsData.meta.totalPages} onClick={() => setPostPage((p) => p + 1)}>→</PageButton>
            </Pagination>}
            </>
          ) : (
            <Empty>Este usuário ainda não tem publicações ou reposts.</Empty>
          )
        ) : loadingReports ? (
          <ReportList>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} style={{ height: 130 }} />
            ))}
          </ReportList>
        ) : reports && reports.data.length > 0 ? (
          <>
            <ReportList>
              {reports.data.map((r) => {
                const location = [r.city, r.state].filter(Boolean).join(', ')
                return (
                  <ReportCard key={r.id} to={`/relatos/${r.id}`}>
                    <ReportHeader>
                      <ReportBadges>
                        <CategoryBadge category={r.category} />
                        <StatusBadge status={r.status} />
                      </ReportBadges>
                      {location && <ReportLocation>{location}</ReportLocation>}
                    </ReportHeader>
                    <ReportTitle>{r.title}</ReportTitle>
                    <PressureBar score={r.pressureScore} />
                    <ReportFooter>
                      <FooterStat>▲ {r._count.votes}</FooterStat>
                      <Dot>·</Dot>
                      <FooterStat>💬 {r._count.comments}</FooterStat>
                      <ReportAgo>{timeAgo(r.createdAt)}</ReportAgo>
                    </ReportFooter>
                  </ReportCard>
                )
              })}
            </ReportList>

            {reports.meta.totalPages > 1 && (
              <Pagination>
                <PageButton disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                  ←
                </PageButton>
                {Array.from({ length: reports.meta.totalPages }, (_, i) => i + 1).map((p) => (
                  <PageButton key={p} $active={p === page} onClick={() => setPage(p)}>
                    {p}
                  </PageButton>
                ))}
                <PageButton
                  disabled={page === reports.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  →
                </PageButton>
              </Pagination>
            )}
          </>
        ) : (
          <Empty>Este usuário ainda não tem relatos públicos.</Empty>
        )}
      </Content>
      <InviteVotzModal isOpen={showInviteModal} onClose={() => setShowInviteModal(false)} />
    </Page>
  )
}
