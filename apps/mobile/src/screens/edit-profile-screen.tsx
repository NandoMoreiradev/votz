import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import Camera from 'lucide-react-native/icons/camera'
import { Redirect, router } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ADDRESS_COPY, PROFILE_DEMOGRAPHICS_PURPOSE, USER_GENDERS, USER_GENDER_LABELS, cepDigits, cepLookupUrl, maskCep, parseCepResponse, type CepAddress, type UserGender } from '@votz/shared-types'
import { Avatar, Button, ErrorText, Field, State } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { ChoiceSheet } from '../components/choice-sheet'
import { birthDateError, birthDateFromIso, birthDateToIso, maskBirthDate } from '../lib/birth-date'
import { useDetail } from '../hooks/use-content'
import { ApiError, api, errorMessage, uploadFile } from '../lib/api'
import { mimeFromName } from '../lib/report-media'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'
import type { PublicProfile } from '../lib/types'

type ImageKind = 'cover' | 'photo'
/** Dados só da própria pessoa (`GET /users/me`), nunca públicos. */
interface PrivateProfile {
  birthDate: string | null; gender: UserGender | null
  phone: string | null; zipCode: string | null; street: string | null; streetNumber: string | null
  complement: string | null; neighborhood: string | null; city: string | null; state: string | null
}
/** Medidas pedidas ao cidadão (iguais às do web). O recorte do celular já abre na proporção certa. */
const IMAGE_SPEC = {
  cover: { aspect: [3, 1] as [number, number], upload: '/storage/upload/cover', field: 'coverUrl' },
  photo: { aspect: [1, 1] as [number, number], upload: '/storage/upload/avatar', field: 'avatarUrl' },
}
const IMAGE_MAX_BYTES = 5 * 1024 * 1024

export default function EditProfileScreen() {
  const { colors, theme } = useAppTheme()
  const user = useSession((s) => s.user)
  const profile = useDetail<PublicProfile>('users', user?.id || '')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const initialized = useRef(false)
  const client = useQueryClient()
  useEffect(() => { if (profile.data && !initialized.current) { setName(profile.data.name || ''); setUsername(profile.data.username || ''); setBio(profile.data.bio || ''); initialized.current = true } }, [profile.data])
  // Data de nascimento e gênero: opcionais, nunca públicos (plano de anúncios, decisão 3). Vêm dos dados privados.
  const privateData = useQuery({ queryKey: ['users', 'me', 'private'], queryFn: () => api<PrivateProfile>('/users/me'), enabled: !!user })
  // Telefone e endereço (como no site): o CEP busca rua, bairro, cidade e UF; número e complemento a pessoa digita.
  const [phone, setPhone] = useState('')
  const [cep, setCep] = useState('')
  const [street, setStreet] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [streetNumber, setStreetNumber] = useState('')
  const [complement, setComplement] = useState('')
  const privateLoaded = useRef(false)
  useEffect(() => {
    const p = privateData.data
    if (!p || privateLoaded.current) return
    privateLoaded.current = true
    setPhone(p.phone ?? ''); setCep(maskCep(p.zipCode ?? '')); setStreet(p.street ?? ''); setNeighborhood(p.neighborhood ?? '')
    setStreetNumber(p.streetNumber ?? ''); setComplement(p.complement ?? '')
  }, [privateData.data])
  const digits = cepDigits(cep)
  const savedZip = privateData.data?.zipCode ?? ''
  const cepLookup = useQuery({
    queryKey: ['cep', digits],
    queryFn: async ({ signal }) => {
      const res = await fetch(cepLookupUrl(digits), { signal })
      if (!res.ok) throw new Error('not_found')
      return parseCepResponse(digits, await res.json())
    },
    enabled: digits.length === 8 && digits !== savedZip,
    retry: false,
    staleTime: Infinity,
  })
  // Endereço achado pelo CEP digitado agora (some se a pessoa mudar o CEP).
  const cepAddress: CepAddress | null = digits.length === 8 && cepLookup.data?.zipCode === digits ? cepLookup.data : null
  const filledFor = useRef('')
  useEffect(() => {
    if (!cepLookup.data || filledFor.current === cepLookup.data.zipCode) return
    filledFor.current = cepLookup.data.zipCode
    setStreet(cepLookup.data.street); setNeighborhood(cepLookup.data.neighborhood)
  }, [cepLookup.data])
  const shownCity = cepAddress?.city || privateData.data?.city || ''
  const shownState = cepAddress?.state || privateData.data?.state || ''
  const savedBirthDate = birthDateFromIso(privateData.data?.birthDate)
  const savedGender = privateData.data?.gender ?? null
  const [birthDate, setBirthDate] = useState<string | null>(null)
  const [gender, setGender] = useState<UserGender | null | undefined>(undefined)
  const [genderSheet, setGenderSheet] = useState(false)
  const shownBirthDate = birthDate ?? savedBirthDate
  const shownGender = gender === undefined ? savedGender : gender
  const birthDateProblem = birthDateError(shownBirthDate)
  const save = useMutation({ mutationFn: () => api<PublicProfile>(`/users/${user!.id}`, { method: 'PATCH', body: JSON.stringify({
    name: name.trim(), ...(username.trim() ? { username: username.trim().replace(/^@/, '').toLowerCase() } : {}), bio: bio.trim(),
    // Vazio apaga (null); sem mudança, não envia.
    ...(birthDate !== null && birthDate !== savedBirthDate ? { birthDate: birthDateToIso(birthDate) } : {}),
    ...(gender !== undefined && gender !== savedGender ? { gender } : {}),
    ...(phone.replace(/\D/g, '') && phone !== (privateData.data?.phone ?? '') ? { phone: phone.trim() } : {}),
    ...(cepAddress ? {
      zipCode: cepAddress.zipCode, street: street.trim() || cepAddress.street, neighborhood: neighborhood.trim() || cepAddress.neighborhood,
      city: cepAddress.city, state: cepAddress.state,
      ...(cepAddress.latitude != null ? { latitude: cepAddress.latitude } : {}), ...(cepAddress.longitude != null ? { longitude: cepAddress.longitude } : {}),
    } : {
      ...(street.trim() !== (privateData.data?.street ?? '') && privateData.data?.zipCode ? { street: street.trim() } : {}),
      ...(neighborhood.trim() !== (privateData.data?.neighborhood ?? '') && privateData.data?.zipCode ? { neighborhood: neighborhood.trim() } : {}),
    }),
    ...(streetNumber.trim() !== (privateData.data?.streetNumber ?? '') ? { streetNumber: streetNumber.trim() } : {}),
    ...(complement.trim() !== (privateData.data?.complement ?? '') ? { complement: complement.trim() } : {}),
  }) }), onSuccess: async (updated) => {
    client.setQueryData(['users', user!.id], updated)
    await client.invalidateQueries({ queryKey: ['users', 'me', 'private'] })
    const current = useSession.getState().user
    if (current) useSession.setState({ user: { ...current, name: updated.name || current.name, username: updated.username, bio: updated.bio } })
    await client.invalidateQueries({ queryKey: ['posts'] })
    router.back()
  } })
  const pickImage = useMutation({
    mutationFn: async (kind: ImageKind) => {
      const spec = IMAGE_SPEC[kind]
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: spec.aspect, quality: 0.85 })
      if (result.canceled) return null
      const asset = result.assets[0]
      const mimeType = asset.mimeType || mimeFromName(asset.fileName || asset.uri) || ''
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) throw new ApiError('Use uma imagem JPG, PNG ou WebP.', 400)
      if (typeof asset.fileSize === 'number' && asset.fileSize > IMAGE_MAX_BYTES) throw new ApiError('A imagem passa de 5 MB. Escolha uma menor.', 400)
      const uploaded = await uploadFile<{ url: string }>(spec.upload, { uri: asset.uri, mimeType })
      await api(`/users/${user!.id}`, { method: 'PATCH', body: JSON.stringify({ [spec.field]: uploaded.url }) })
      return { field: spec.field, url: uploaded.url }
    },
    onSuccess: (changed) => {
      if (!changed) return
      client.setQueryData<PublicProfile>(['users', user!.id], (old) => old && { ...old, [changed.field]: changed.url })
      if (changed.field === 'avatarUrl') {
        const current = useSession.getState().user
        if (current) useSession.setState({ user: { ...current, avatarUrl: changed.url } })
        void client.invalidateQueries({ queryKey: ['posts'] })
      }
    },
  })
  if (!user) return <Redirect href="/login" />
  const cleanUsername = username.replace(/^@/, '').toLowerCase()
  const valid = name.trim().length >= 2 && (cleanUsername ? /^[a-z0-9_]{3,30}$/.test(cleanUsername) : !profile.data?.username) && !birthDateProblem
  return <Screen><Toolbar title="Editar perfil" back right={<Button title="Salvar" loading={save.isPending} disabled={!profile.data || !valid} onPress={() => save.mutate()} />} />
    {!profile.data ? <State loading={profile.isPending} title={profile.isPending ? 'Carregando perfil…' : 'Não foi possível carregar'} retry={() => { void profile.refetch() }} /> : <FormScroll>
      <View>
        <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: colors.badgeBg }}>
          {profile.data.coverUrl ? <Image source={profile.data.coverUrl} recyclingKey={profile.data.coverUrl} accessibilityLabel="Capa atual" style={{ width: '100%', aspectRatio: 3 }} contentFit="cover" /> : <View style={{ width: '100%', aspectRatio: 3 }} />}
          <Pressable accessibilityRole="button" accessibilityLabel="Alterar capa" disabled={pickImage.isPending} onPress={() => pickImage.mutate('cover')} style={{ position: 'absolute', right: 8, top: 8, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#0D0D0D99', opacity: pickImage.isPending ? 0.5 : 1 }}><Camera size={15} color="#FFFFFF" /><Text style={{ color: '#FFFFFF', fontFamily: theme.fonts.medium, fontSize: 13 }}>{pickImage.isPending && pickImage.variables === 'cover' ? 'Enviando…' : 'Alterar capa'}</Text></Pressable>
        </View>
        <View style={{ alignItems: 'center', marginTop: -38, gap: 8 }}>
          <View style={{ borderWidth: 4, borderColor: colors.background, borderRadius: 44, backgroundColor: colors.background }}><Avatar name={name || user.name} uri={profile.data.avatarUrl} size={76} /></View>
          <Button secondary title={pickImage.isPending && pickImage.variables === 'photo' ? 'Enviando…' : 'Alterar foto'} disabled={pickImage.isPending} onPress={() => pickImage.mutate('photo')} />
        </View>
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>Capa: 1500 × 500 px (bem larga, 3:1). Foto: 400 × 400 px (quadrada). JPG, PNG ou WebP, até 5 MB. O celular abre o recorte para você ajustar.</Text>
      <ErrorText message={pickImage.isError ? errorMessage(pickImage.error) : undefined} />
      <Field label="Nome" value={name} onChangeText={setName} maxLength={80} autoComplete="name" editable={!save.isPending} />
      <Field label="Nome de usuário" value={username} onChangeText={setUsername} placeholder="seu_nome" autoCapitalize="none" autoCorrect={false} maxLength={30} editable={!save.isPending} />
      <Text style={{ color: colors.muted, fontSize: 12 }}>De 3 a 30 caracteres: letras, números e sublinhado.</Text>
      <Field label="Bio" value={bio} onChangeText={setBio} placeholder="Como você participa da sua comunidade?" multiline maxLength={300} editable={!save.isPending} />
      <Text style={{ textAlign: 'right', color: colors.muted, fontSize: 12 }}>{bio.length}/300</Text>
      <View style={{ gap: 10, paddingTop: 6 }}>
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary }}>Sobre você</Text>
        <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>{PROFILE_DEMOGRAPHICS_PURPOSE}</Text>
        <Field label="Data de nascimento (opcional)" value={shownBirthDate} onChangeText={(value) => setBirthDate(maskBirthDate(value))} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} editable={!save.isPending && !privateData.isPending} accessibilityHint="Opcional. Não aparece no seu perfil." />
        <ErrorText message={birthDateProblem ?? undefined} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Gênero (opcional): ${shownGender ? USER_GENDER_LABELS[shownGender] : 'não informado'}`} disabled={save.isPending || privateData.isPending} onPress={() => setGenderSheet(true)} style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' }}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Gênero (opcional)</Text>
          <Text style={{ color: colors.primary, fontSize: 15 }}>{shownGender ? USER_GENDER_LABELS[shownGender] : 'Não informar'}</Text>
        </Pressable>
        {!!shownGender && <Button secondary title="Não informar gênero" disabled={save.isPending} onPress={() => setGender(null)} />}
      </View>
      <View style={{ gap: 10, paddingTop: 6 }}>
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary }}>{ADDRESS_COPY.locationTitle}</Text>
        <Field label={ADDRESS_COPY.phone} value={phone} onChangeText={setPhone} placeholder={ADDRESS_COPY.phonePlaceholder} keyboardType="phone-pad" autoComplete="tel" maxLength={20} editable={!save.isPending && !privateData.isPending} />
        <Field label={ADDRESS_COPY.cep} value={cep} onChangeText={(value) => setCep(maskCep(value))} placeholder="00000-000" keyboardType="number-pad" autoComplete="postal-code" maxLength={9} editable={!save.isPending && !privateData.isPending} />
        {cepLookup.isFetching && <Text style={{ color: colors.muted, fontSize: 12 }}>{ADDRESS_COPY.cepLoading}</Text>}
        <ErrorText message={cepLookup.isError ? ADDRESS_COPY.cepNotFound : undefined} />
        {!!shownCity && <Text style={{ color: colors.text, fontSize: 14 }}>{ADDRESS_COPY.cityState(shownCity, shownState)}</Text>}
        {(!!cepAddress || !!savedZip) && <>
          <Field label={ADDRESS_COPY.street} value={street} onChangeText={setStreet} maxLength={200} editable={!save.isPending} />
          <Field label={ADDRESS_COPY.neighborhood} value={neighborhood} onChangeText={setNeighborhood} maxLength={100} editable={!save.isPending} />
        </>}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label={ADDRESS_COPY.number} value={streetNumber} onChangeText={setStreetNumber} placeholder="1000" maxLength={20} editable={!save.isPending} /></View>
          <View style={{ flex: 1 }}><Field label={ADDRESS_COPY.complement} value={complement} onChangeText={setComplement} placeholder="Apto 42" maxLength={60} editable={!save.isPending} /></View>
        </View>
      </View>
      <ErrorText message={save.isError ? errorMessage(save.error) : undefined} />
    </FormScroll>}
    <ChoiceSheet visible={genderSheet} title="Gênero" options={USER_GENDERS.map((value) => ({ value, label: USER_GENDER_LABELS[value] }))} value={shownGender} onChange={(value) => setGender(value)} onClose={() => setGenderSheet(false)} />
  </Screen>
}
