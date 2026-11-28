import styled from 'styled-components'
import { PROFILE_TAB_LABELS, type ProfileTab } from '@votz/shared-types'

const Bar = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 20px;
`
const Tab = styled.button<{ $active: boolean }>`
  padding: 7px 18px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ $active, theme }) => ($active ? theme.colors.primary : theme.colors.border)};
  background: ${({ $active, theme }) => ($active ? theme.colors.primary : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.colors.onAccent : theme.colors.muted)};
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;
  transition: all 0.15s;
  &:hover {
    border-color: ${({ theme }) => theme.colors.primaryText};
    color: ${({ $active, theme }) => ($active ? theme.colors.onAccent : theme.colors.primaryText)};
  }
`

/** Abas do perfil, na ordem e com os nomes de @votz/shared-types (as mesmas do celular). */
export function ProfileTabBar({ tabs, value, onChange, labels = {} }: {
  tabs: readonly ProfileTab[]
  value: ProfileTab
  onChange: (tab: ProfileTab) => void
  labels?: Partial<Record<ProfileTab, string>>
}) {
  return (
    <Bar role="tablist" aria-label="Conteúdo do perfil">
      {tabs.map((tab) => (
        <Tab key={tab} type="button" role="tab" aria-selected={value === tab} $active={value === tab} onClick={() => onChange(tab)}>
          {labels[tab] ?? PROFILE_TAB_LABELS[tab]}
        </Tab>
      ))}
    </Bar>
  )
}
