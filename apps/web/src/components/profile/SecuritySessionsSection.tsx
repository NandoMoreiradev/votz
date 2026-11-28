import { useState } from 'react'
import styled, { useTheme } from 'styled-components'
import { ACCOUNT_SECURITY_COPY as COPY, newPasswordError } from '@votz/shared-types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ActiveSessionView } from '@votz/shared-types'
import { api } from '../../lib/api'
import { useAuthStore } from '../../store/auth.store'
import { useMe } from '../../hooks/useAuth'

const Card = styled.section`
  margin-top: 24px;
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 28px 32px;
  @media (max-width: 600px) { padding: 20px 16px; }
`

const Title = styled.h2`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 6px;
`

const Desc = styled.p`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 18px;
  line-height: 1.5;
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 12px;
`

const Label = styled.label`
  font-size: 0.875rem;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.text};
`

const Input = styled.input`
  height: 42px;
  padding: 0 14px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) => theme.colors.surface};
`

const Btn = styled.button<{ $danger?: boolean }>`
  padding: 9px 16px;
  border-radius: ${({ theme }) => theme.radii.md};
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  border: 1.5px solid ${({ $danger, theme }) => ($danger ? theme.colors.action : theme.colors.primary)};
  color: ${({ $danger, theme }) => ($danger ? theme.colors.action : theme.colors.primary)};
  background: transparent;
  &:hover {
    background: ${({ $danger, theme }) => ($danger ? theme.colors.action : theme.colors.primary)};
    color: #fff;
  }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`

const SessionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  flex-wrap: wrap;
`

const Feedback = styled.p<{ $error?: boolean }>`
  font-size: 0.875rem;
  margin-top: 8px;
  color: ${({ $error, theme }) => ($error ? theme.colors.action : theme.colors.positiveText)};
`

export function SecuritySessionsSection() {
  const theme = useTheme()
  const { user } = useAuthStore()
  const { data: me, refetch: refetchMe } = useMe()
  const qc = useQueryClient()

  const hasPassword = me?.hasPassword ?? user?.hasPassword ?? true
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdFeedback, setPwdFeedback] = useState<{ msg: string; error?: boolean } | null>(null)

  const sessionsQuery = useQuery({
    queryKey: ['auth', 'sessions'],
    queryFn: () => api.get<ActiveSessionView[]>('/auth/sessions').then((r) => r.data),
    enabled: !!user,
  })

  const changePwdMut = useMutation({
    mutationFn: (payload: { currentPassword?: string; newPassword: string }) =>
      api.post('/auth/change-password', payload).then((r) => r.data),
    onSuccess: () => {
      setPwdFeedback({ msg: hasPassword ? COPY.password.doneChange : COPY.password.doneSet })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      void refetchMe()
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message
      setPwdFeedback({ msg: Array.isArray(msg) ? msg[0] : msg || COPY.password.failed, error: true })
    },
  })

  const revokeOneMut = useMutation({
    mutationFn: (familyId: string) => api.delete(`/auth/sessions/${familyId}`).then((r) => r.data),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] }) },
  })

  const revokeOthersMut = useMutation({
    mutationFn: () => api.delete('/auth/sessions').then((r) => r.data),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] }) },
  })

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPwdFeedback(null)
    const problem = newPasswordError(newPassword, confirmPassword)
    if (problem) {
      setPwdFeedback({ msg: problem, error: true })
      return
    }
    changePwdMut.mutate({
      ...(hasPassword ? { currentPassword } : {}),
      newPassword,
    })
  }

  const sessions = sessionsQuery.data ?? []

  return (
    <>
      <Card>
        <Title>{hasPassword ? COPY.password.titleChange : COPY.password.titleSet}</Title>
        <Desc>
          {hasPassword ? COPY.password.descChange : COPY.password.descSet}
        </Desc>
        <form onSubmit={handlePasswordSubmit}>
          {hasPassword && (
            <Field>
              <Label htmlFor="cur-pwd">{COPY.password.current}</Label>
              <Input
                id="cur-pwd"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </Field>
          )}
          <Field>
            <Label htmlFor="new-pwd">{COPY.password.next}</Label>
            <Input
              id="new-pwd"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />
          </Field>
          <Field>
            <Label htmlFor="cnf-pwd">{COPY.password.confirm}</Label>
            <Input
              id="cnf-pwd"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />
          </Field>
          {pwdFeedback && <Feedback $error={pwdFeedback.error}>{pwdFeedback.msg}</Feedback>}
          <div style={{ marginTop: 14 }}>
            <Btn type="submit" disabled={changePwdMut.isPending}>
              {changePwdMut.isPending ? COPY.password.saving : hasPassword ? COPY.password.submitChange : COPY.password.submitSet}
            </Btn>
          </div>
        </form>
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <Title>{COPY.sessions.title}</Title>
            <Desc>{COPY.sessions.desc}</Desc>
          </div>
          {sessions.length > 1 && (
            <Btn type="button" $danger disabled={revokeOthersMut.isPending} onClick={() => revokeOthersMut.mutate()}>
              {revokeOthersMut.isPending ? COPY.sessions.revoking : COPY.sessions.revokeOthers}
            </Btn>
          )}
        </div>

        {sessionsQuery.isLoading ? (
          <p style={{ fontSize: '0.875rem', color: theme.colors.muted }}>{COPY.sessions.loading}</p>
        ) : sessions.length === 0 ? (
          <p style={{ fontSize: '0.875rem', color: theme.colors.muted }}>{COPY.sessions.empty}</p>
        ) : (
          sessions.map((s) => (
            <SessionRow key={s.familyId}>
              <div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                  {s.current ? COPY.sessions.current : COPY.sessions.other(s.familyId)}
                </div>
                <div style={{ fontSize: '0.8125rem', color: theme.colors.muted }}>
                  {COPY.sessions.dates(s.createdAt, s.expiresAt)}
                </div>
              </div>
              {!s.current && (
                <Btn type="button" $danger disabled={revokeOneMut.isPending} onClick={() => revokeOneMut.mutate(s.familyId)}>
                  {COPY.sessions.revoke}
                </Btn>
              )}
            </SessionRow>
          ))
        )}
      </Card>
    </>
  )
}
