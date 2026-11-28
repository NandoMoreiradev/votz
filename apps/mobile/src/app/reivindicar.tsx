import { useLocalSearchParams } from 'expo-router'
import ClaimProfileScreen from '../screens/claim-profile-screen'
import { Screen, Toolbar } from '../components/screen'
import { State } from '../components/ui'

/** /reivindicar?kind=politicians|entities&id=... */
export default function Reivindicar() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>()
  if ((kind !== 'politicians' && kind !== 'entities') || !id) return <Screen><Toolbar title="Reivindicar perfil" back /><State title="Perfil não encontrado" /></Screen>
  return <ClaimProfileScreen kind={kind} id={id} />
}
