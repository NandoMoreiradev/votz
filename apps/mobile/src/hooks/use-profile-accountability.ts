import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { PublicAnalytics } from '../lib/profile-types'
import type { Debate, Page } from '../lib/types'

/** Indicadores públicos de atendimento (mesma rota do web). */
export function usePublicAnalytics(orgType: 'POLITICIAN' | 'ENTITY', id: string, period: string) {
  const path = orgType === 'POLITICIAN' ? 'politicians' : 'entities'
  return useQuery({
    queryKey: ['analytics', 'public', path, id, period],
    queryFn: ({ signal }) => api<PublicAnalytics>(`/analytics/public/${path}/${id}?period=${period}`, { signal }),
    enabled: !!id,
    staleTime: 60_000,
    retry: false,
  })
}

/** Debates de que o político participa (aba Debates do perfil). */
export function usePoliticianDebates(politicianId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['debates', 'politician', politicianId],
    queryFn: ({ signal }) => api<Page<Debate>>(`/debates?politicianId=${encodeURIComponent(politicianId)}&limit=20`, { signal }),
    enabled: enabled && !!politicianId,
    staleTime: 30_000,
  })
}
