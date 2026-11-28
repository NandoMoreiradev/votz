import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { PROFILE_LOAD_COPY } from '@votz/shared-types'
import { PostCard } from '../posts/PostCard'
import { usePostsFeed } from '../../hooks/usePosts'
import { ProfileLoadError } from './ProfileLoadError'

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`
const Skeleton = styled.div`
  height: 130px;
  background: ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  animation: pulse 1.4s ease-in-out infinite;
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
`
const Empty = styled.p`
  text-align: center;
  color: ${({ theme }) => theme.colors.muted};
  padding: 40px 0;
`
const Pager = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.875rem;
`
const PageBtn = styled.button`
  min-width: 34px;
  height: 34px;
  border-radius: ${({ theme }) => theme.radii.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;
  &:disabled { opacity: 0.4; cursor: not-allowed; }
`

/** Aba "Publicações" de político, entidade e empresa: o que a página publicou na linha do tempo. */
export function ProfileOrgPosts({ orgId }: { orgId: string }) {
  const [page, setPage] = useState(1)
  const posts = usePostsFeed({ authorOrgId: orgId, sort: 'recent', page, limit: 20, enabled: !!orgId })
  useEffect(() => { setPage(1) }, [orgId])

  if (posts.isLoading) return <List>{[1, 2, 3].map((i) => <Skeleton key={i} />)}</List>
  if (posts.isError) return <ProfileLoadError error={posts.error} onRetry={() => { void posts.refetch() }} list />
  const data = posts.data
  if (!data || data.data.length === 0) return <Empty>{PROFILE_LOAD_COPY.emptyPosts}</Empty>
  return (
    <>
      <List>{data.data.map((post) => <PostCard key={post.id} post={post} />)}</List>
      {data.meta.totalPages > 1 && (
        <Pager>
          <PageBtn type="button" aria-label="Publicações anteriores" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>←</PageBtn>
          <span>{page} de {data.meta.totalPages}</span>
          <PageBtn type="button" aria-label="Próximas publicações" disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>→</PageBtn>
        </Pager>
      )}
    </>
  )
}
