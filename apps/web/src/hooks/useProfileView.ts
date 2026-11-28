import { profileView, type ProfileViewSubject } from '@votz/shared-types'
import { useAuthStore } from '../store/auth.store'
import { useMyProfiles } from './useAuth'
import { useConversationCapabilities } from './useConversations'

/**
 * O que cada pessoa vê num perfil (seguir, mensagem, relatar, editar, reivindicar, abas).
 * As regras ficam em `@votz/shared-types` (profile-view) e são as mesmas do celular.
 */
export function useProfileView(subject: ProfileViewSubject) {
  const { user, activeContext, sessionReady } = useAuthStore()
  const { data: profiles } = useMyProfiles(!!user && sessionReady)
  const capabilities = useConversationCapabilities()
  return profileView(subject, {
    userId: user?.id ?? null,
    activeContext,
    orgs: profiles?.orgs,
    messagingEnabled: !!capabilities.data?.messagingEnabled,
  })
}
