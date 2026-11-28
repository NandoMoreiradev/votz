import styled, { useTheme } from 'styled-components'
import { rateTone, type ProfileTone } from '@votz/shared-types'
import { ProfileMetrics } from '../../types/api'

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  background: ${({ theme }) => theme.colors.border};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  overflow: hidden;
  margin: 12px 0 0;
`

const Cell = styled.div`
  background: ${({ theme }) => theme.colors.white};
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 1px;
`

const Value = styled.span<{ $color?: string }>`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 1rem;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ $color, theme }) => $color ?? theme.colors.text};
`

const Label = styled.span`
  font-size: 0.6875rem;
  color: ${({ theme }) => theme.colors.muted};
  text-transform: uppercase;
  letter-spacing: 0.04em;
`

interface Props {
  metrics: ProfileMetrics
}

export function MetricsBar({ metrics }: Props) {
  const theme = useTheme()
  // Mesmos cortes do celular (rateTone em @votz/shared-types), com as cores do tema claro ou escuro.
  const color = (tone: ProfileTone) =>
    tone === 'positive' ? theme.colors.positive : tone === 'warning' ? theme.colors.warning : tone === 'action' ? theme.colors.action : theme.colors.text
  return (
    <Grid>
      <Cell>
        <Value $color={color(rateTone(metrics.responseRate))}>{metrics.responseRate}%</Value>
        <Label>Respondidos</Label>
      </Cell>
      <Cell>
        <Value $color={color(rateTone(metrics.resolutionRate))}>{metrics.resolutionRate}%</Value>
        <Label>Resolvidos</Label>
      </Cell>
      <Cell>
        <Value $color={color(rateTone(metrics.contestationRate, 'lowerIsBetter'))}>{metrics.contestationRate}%</Value>
        <Label>Contestados</Label>
      </Cell>
    </Grid>
  )
}
