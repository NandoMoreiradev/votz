import { useState } from 'react'
import { Text, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ACCOUNT_PRIVACY_COPY as COPY } from '@votz/shared-types'
import { Button, ErrorText, Field } from '../components/ui'
import { FormScroll, Screen, Toolbar } from '../components/screen'
import { ApiError, api, clearTokens, errorMessage, json } from '../lib/api'
import { queryClient } from '../lib/query-client'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'

/** "Privacidade e dados" (LGPD): baixar os dados e encerrar a conta. Mesmos textos e regras do site. */
export default function PrivacyScreen() {
  const { colors, theme } = useAppTheme()
  const user = useSession((s) => s.user)
  const me = useQuery({ queryKey: ['users', 'me', 'account'], queryFn: () => api<{ email: string; hasPassword: boolean }>('/users/me'), enabled: !!user })
  const hasPassword = me.data?.hasPassword ?? true
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const exportData = useMutation({ mutationFn: () => api('/users/me/data-export', json({})) })
  const deleteAccount = useMutation({
    mutationFn: () => api('/users/me', { method: 'DELETE', body: JSON.stringify(hasPassword ? { password: confirmation } : { confirmEmail: confirmation.trim() }) }),
    onSuccess: async () => {
      // A conta não existe mais: a saída pelo servidor pode falhar, então limpa a sessão do aparelho de qualquer jeito.
      await useSession.getState().logout().catch(async () => {
        await clearTokens()
        queryClient.clear()
        useSession.setState({ user: null, activeContext: null, restoreError: false })
      })
      router.replace('/')
    },
    onError: (error) => setDeleteError(error instanceof ApiError && error.message ? errorMessage(error) : hasPassword ? COPY.deleteErrorPassword : COPY.deleteErrorEmail),
  })

  if (!user) return <Redirect href="/login" />

  function confirmDelete() {
    if (!confirmation.trim()) {
      setDeleteError(hasPassword ? COPY.deleteConfirmPassword : COPY.deleteEmptyEmail)
      return
    }
    setDeleteError('')
    deleteAccount.mutate()
  }

  const rowStyle = { gap: 8, paddingVertical: 16, borderTopWidth: 1, borderColor: colors.border }
  const labelStyle = { fontFamily: theme.fonts.medium, fontSize: 15, color: colors.text }
  const hintStyle = { color: colors.muted, fontSize: 13, lineHeight: 19 }

  return <Screen>
    <Toolbar title={COPY.title} back />
    <FormScroll>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 21 }}>{COPY.intro}</Text>

      <View style={rowStyle}>
        <Text style={labelStyle}>{COPY.exportLabel}</Text>
        <Text style={hintStyle}>{COPY.exportHint}</Text>
        {exportData.isSuccess && <Text accessibilityRole="alert" style={{ color: colors.positive, fontSize: 13 }}>{COPY.exportSuccess}</Text>}
        <ErrorText message={exportData.isError ? COPY.exportError : undefined} />
        <Button secondary title={exportData.isPending ? COPY.exportPending : COPY.exportAction} loading={exportData.isPending} onPress={() => exportData.mutate()} />
      </View>

      <View style={[rowStyle, { borderBottomWidth: 1 }]}>
        <Text style={labelStyle}>{COPY.deleteLabel}</Text>
        <Text style={hintStyle}>{COPY.deleteHint}</Text>
        {!deleteOpen
          ? <Button title={COPY.deleteAction} onPress={() => setDeleteOpen(true)} />
          : <View style={{ gap: 10, paddingTop: 6 }}>
            <Text style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary }}>{COPY.deleteTitle}</Text>
            <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>{COPY.deleteWarning}</Text>
            <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>{hasPassword ? COPY.deleteConfirmPassword : COPY.deleteConfirmEmail(me.data?.email ?? user.email ?? '')}</Text>
            <Field
              value={confirmation}
              onChangeText={setConfirmation}
              placeholder={hasPassword ? COPY.deletePasswordPlaceholder : COPY.deleteEmailPlaceholder}
              secureTextEntry={hasPassword}
              keyboardType={hasPassword ? 'default' : 'email-address'}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!deleteAccount.isPending}
              onSubmitEditing={confirmDelete}
            />
            <ErrorText message={deleteError || undefined} />
            <Button title={deleteAccount.isPending ? COPY.deletePending : COPY.deleteConfirm} loading={deleteAccount.isPending} disabled={!confirmation.trim()} onPress={confirmDelete} />
            <Button secondary title={COPY.deleteCancel} disabled={deleteAccount.isPending} onPress={() => { setDeleteOpen(false); setConfirmation(''); setDeleteError('') }} />
          </View>}
      </View>
    </FormScroll>
  </Screen>
}
