import styled from 'styled-components'
import { PROFILE_LOAD_COPY, type ProfileKind } from '@votz/shared-types'
import { apiErrorMessage } from '../../lib/api-error'

const Box = styled.div`
  text-align: center;
  padding: 40px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
`
const Title = styled.p`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.md};
  color: ${({ theme }) => theme.colors.text};
  margin: 0;
`
const Detail = styled.p`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
  margin: 0;
`
const RetryBtn = styled.button`
  margin-top: 6px;
  padding: 7px 16px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: transparent;
  color: ${({ theme }) => theme.colors.primaryText};
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;
  &:hover { border-color: ${({ theme }) => theme.colors.primaryText}; }
`

function isNotFound(error: unknown): boolean {
  return (error as { response?: { status?: number } } | null)?.response?.status === 404
}

/**
 * Erro ao abrir um perfil ou uma lista dele, com "Tentar novamente" (como no celular).
 * "Não encontrado" só aparece quando a API diz 404; queda de rede não vira "não encontrado".
 */
export function ProfileLoadError({ error, onRetry, kind, list = false }: { error: unknown; onRetry: () => void; kind?: ProfileKind; list?: boolean }) {
  if (!list && kind && isNotFound(error)) {
    return <Box><Title>{PROFILE_LOAD_COPY.notFound[kind]}</Title></Box>
  }
  return (
    <Box role="alert">
      <Title>{list ? PROFILE_LOAD_COPY.listFailed : PROFILE_LOAD_COPY.openFailed}</Title>
      <Detail>{apiErrorMessage(error, 'Verifique a sua conexão e tente de novo.')}</Detail>
      <RetryBtn type="button" onClick={onRetry}>{PROFILE_LOAD_COPY.retry}</RetryBtn>
    </Box>
  )
}
