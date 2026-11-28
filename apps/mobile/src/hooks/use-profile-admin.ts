import * as ImagePicker from 'expo-image-picker'
import * as DocumentPicker from 'expo-document-picker'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CLAIM_DOC_UPLOAD_PATH,
  PROFILE_IMAGE_SPECS,
  claimDocError,
  profileImageError,
  profileImageTarget,
  type ProfileImageKind,
  type ProfileKind,
} from '@votz/shared-types'
import { ApiError, api, uploadFile } from '../lib/api'
import { mimeFromName } from '../lib/report-media'
import { useSession } from '../lib/session'

/** Abre a galeria já no recorte da imagem e devolve o arquivo validado (ou nulo se a pessoa desistiu). */
export async function pickProfileImage(image: ProfileImageKind): Promise<{ uri: string; mimeType: string } | null> {
  const spec = PROFILE_IMAGE_SPECS[image]
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [spec.ratio, 1], quality: 0.85 })
  if (result.canceled) return null
  const asset = result.assets[0]
  const mimeType = asset.mimeType || mimeFromName(asset.fileName || asset.uri) || ''
  const problem = profileImageError(mimeType, asset.fileSize, image)
  if (problem) throw new ApiError(problem, 400)
  return { uri: asset.uri, mimeType }
}

/** Envia a imagem e devolve o endereço dela (ainda sem salvar no perfil). */
export async function uploadProfileImage(kind: ProfileKind, image: ProfileImageKind, file: { uri: string; mimeType: string }) {
  return uploadFile<{ url: string }>(profileImageTarget(kind, image).uploadPath, file)
}

/** Troca capa, foto ou logomarca direto no perfil (como o botão "Alterar capa" do web). */
export function useProfileImageChange(kind: ProfileKind, id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (image: ProfileImageKind) => {
      const file = await pickProfileImage(image)
      if (!file) return null
      const { url } = await uploadProfileImage(kind, image, file)
      const { field } = profileImageTarget(kind, image)
      await api(`/${kind}/${id}`, { method: 'PATCH', body: JSON.stringify({ [field]: url }) })
      return { field, url }
    },
    onSuccess: (changed) => {
      if (!changed) return
      client.setQueryData([kind, id], (old: unknown) => (old && typeof old === 'object' ? { ...old, [changed.field]: changed.url } : old))
      void client.invalidateQueries({ queryKey: ['my-profiles'] })
    },
  })
}

/** Salva a edição do perfil institucional (PATCH) e atualiza a página. */
export function useUpdateOrgProfile(kind: 'politicians' | 'entities', id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => api(`/${kind}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [kind, id] })
      const context = useSession.getState().activeContext
      if (context?.id === id) void client.invalidateQueries({ queryKey: ['my-profiles'] })
    },
  })
}

export interface Party { id: string; name: string; abbreviation: string; number: number }

export function useParties(enabled = true) {
  return useQuery({ queryKey: ['parties'], queryFn: ({ signal }) => api<Party[]>('/parties', { signal }), enabled, staleTime: 60 * 60 * 1000 })
}

/** Escolhe e envia um documento de verificação (foto ou PDF). Devolve a chave guardada pela API. */
export function useClaimDocUpload() {
  return useMutation({
    mutationFn: async () => {
      const result = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], copyToCacheDirectory: true, multiple: false })
      if (result.canceled) return null
      const asset = result.assets[0]
      const mimeType = asset.mimeType || mimeFromName(asset.name) || ''
      const problem = claimDocError(mimeType, asset.size)
      if (problem) throw new ApiError(problem, 400)
      const { key } = await uploadFile<{ key: string }>(CLAIM_DOC_UPLOAD_PATH, { uri: asset.uri, mimeType })
      return { key, name: asset.name }
    },
  })
}
