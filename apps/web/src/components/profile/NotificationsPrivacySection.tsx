import styled, { useTheme } from 'styled-components'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CIVIC_PRIVACY_OPTIONS as CIVIC_PRIVACY,
  NOTIFICATION_CHANNEL_OPTIONS as CHANNELS,
  NOTIFICATION_EVENT_OPTIONS as EVENTS,
  NOTIFICATION_SETTINGS_COPY as COPY,
  QUIET_HOURS_DEFAULT_END,
  quietHoursPatch,
  type UserAccountPreferencesView,
} from '@votz/shared-types'
import { api } from '../../lib/api'
import { useAuthStore } from '../../store/auth.store'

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

const Row = styled.label`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  cursor: pointer;
`

const RowText = styled.div`
  flex: 1;
  strong { display: block; font-size: 0.9375rem; color: ${({ theme }) => theme.colors.text}; font-weight: 600; }
  span { display: block; font-size: 0.8125rem; color: ${({ theme }) => theme.colors.muted}; margin-top: 2px; }
`

const Select = styled.select`
  height: 36px;
  padding: 0 10px;
  border: 1px solid ${({ theme }) => theme.colors.borderStrong};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.875rem;
`

export function NotificationsPrivacySection() {
  const theme = useTheme()
  const user = useAuthStore((s) => s.user)
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: ['users', 'me', 'preferences'],
    queryFn: () => api.get<UserAccountPreferencesView>('/users/me/preferences').then((r) => r.data),
    enabled: !!user,
  })

  const mut = useMutation({
    mutationFn: (patch: Partial<UserAccountPreferencesView>) =>
      api.patch<UserAccountPreferencesView>('/users/me/preferences', patch).then((r) => r.data),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: ['users', 'me', 'preferences'] })
      const prev = qc.getQueryData<UserAccountPreferencesView>(['users', 'me', 'preferences'])
      if (prev) qc.setQueryData(['users', 'me', 'preferences'], { ...prev, ...patch })
      return { prev }
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.prev) qc.setQueryData(['users', 'me', 'preferences'], ctx.prev)
    },
  })

  const prefs = query.data
  if (query.isLoading || !prefs) {
    return <Card>{COPY.loading}</Card>
  }

  return (
    <>
      <Card>
        <Title>{COPY.channelsTitle}</Title>
        <Desc>{COPY.channelsDesc}</Desc>
        {CHANNELS.map((item) => (
          <Row key={item.key}>
            <RowText>
              <strong>{item.title}</strong>
              <span>{item.hint}</span>
            </RowText>
            <input
              type="checkbox"
              checked={prefs[item.key]}
              onChange={(e) => mut.mutate({ [item.key]: e.target.checked })}
            />
          </Row>
        ))}
      </Card>

      <Card>
        <Title>{COPY.eventsTitle}</Title>
        <Desc>{COPY.eventsDesc}</Desc>
        {EVENTS.map((item) => (
          <Row key={item.key}>
            <RowText>
              <strong>{item.title}</strong>
              <span>{item.hint}</span>
            </RowText>
            <input
              type="checkbox"
              checked={prefs[item.key]}
              onChange={(e) => mut.mutate({ [item.key]: e.target.checked })}
            />
          </Row>
        ))}

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', paddingTop: 14, borderTop: `1px solid ${theme.colors.border}`, marginTop: 6 }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{COPY.quietLabel}</span>
          <Select
            value={prefs.quietHoursStart === null ? '' : String(prefs.quietHoursStart)}
            onChange={(e) =>
              mut.mutate(quietHoursPatch(e.target.value === '' ? null : Number(e.target.value), prefs.quietHoursEnd))
            }
          >
            <option value="">{COPY.quietOff}</option>
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>{COPY.quietFrom(h)}</option>
            ))}
          </Select>
          {prefs.quietHoursStart !== null && (
            <Select
              value={String(prefs.quietHoursEnd ?? QUIET_HOURS_DEFAULT_END)}
              onChange={(e) => mut.mutate({ quietHoursEnd: Number(e.target.value) })}
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>{COPY.quietUntil(h)}</option>
              ))}
            </Select>
          )}
        </div>
      </Card>

      <Card>
        <Title>{COPY.civicTitle}</Title>
        <Desc>{COPY.civicDesc}</Desc>
        {CIVIC_PRIVACY.map((item) => (
          <Row key={item.key}>
            <RowText>
              <strong>{item.title}</strong>
              <span>{item.hint}</span>
            </RowText>
            <input
              type="checkbox"
              checked={prefs[item.key]}
              onChange={(e) => mut.mutate({ [item.key]: e.target.checked })}
            />
          </Row>
        ))}
      </Card>
    </>
  )
}
