import { useState, useRef } from 'react'
import styled from 'styled-components'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Navbar } from '../components/layout/Navbar'
import { Button } from '../components/ui/Button'
import { useAuthStore } from '../store/auth.store'
import { api } from '../lib/api'
import { Politician } from '../types/api'
import { CLAIM_COPY, CLAIM_DOC_TYPES, CLAIM_NOTE_MAX, ENTITY_TYPE_LABELS, claimDocError, claimRequestBody, CLAIM_DOC_UPLOAD_PATH } from '@votz/shared-types'

// ── Types ─────────────────────────────────────────────────────────────────────

type OrgType = 'entidade' | 'politico'

// ── Styled (padrão MyProfile / RequestRegistration) ───────────────────────────

const Page = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.neutral};
`

const Content = styled.div`
  max-width: 1480px;
  margin: 0 auto;
  padding: 24px 32px 64px;

  @media (max-width: 720px) { padding: 16px 16px 48px; }
`

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
  margin-bottom: 24px;
  transition: color 0.15s;
  &:hover { color: ${({ theme }) => theme.colors.text}; }
`

const PageTitle = styled.h1`
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes['2xl']};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 8px;
`

const PageDesc = styled.p`
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.colors.muted};
  line-height: 1.6;
  margin-bottom: 28px;
`

const ProfileCard = styled.div`
  background: ${({ theme }) => theme.colors.primary}08;
  border: 1px solid ${({ theme }) => theme.colors.primary}30;
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 20px 24px;
  margin-bottom: 24px;
`

const ProfileName = styled.div`
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  font-size: 1rem;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 4px;
`

const ProfileMeta = styled.div`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.muted};
`

const Card = styled.div`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
`

const SectionTitle = styled.p`
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.muted};
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding-top: 8px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`

const InfoBox = styled.div<{ $variant: 'info' | 'success' | 'error' }>`
  padding: 14px 18px;
  border-radius: ${({ theme }) => theme.radii.md};
  font-size: 0.875rem;
  line-height: 1.5;
  ${({ $variant, theme }) => {
    const tone = $variant === 'success' ? theme.colors.positive : $variant === 'error' ? theme.colors.action : theme.colors.info
    return `background: ${tone}14; border: 1px solid ${tone}40;`
  }}
  color: ${({ theme }) => theme.colors.text};
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`

const Label = styled.label`
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.text};
`

const Required = styled.span`
  color: ${({ theme }) => theme.colors.action};
`

const Optional = styled.span`
  font-weight: 400;
  color: ${({ theme }) => theme.colors.muted};
`

const Hint = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.muted};
`

const Textarea = styled.textarea`
  width: 100%;
  padding: 10px 14px;
  border: 1.5px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  font-size: 0.9375rem;
  color: ${({ theme }) => theme.colors.text};
  background: ${({ theme }) => theme.colors.white};
  box-sizing: border-box;
  resize: vertical;
  min-height: 90px;
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s;
  &:focus { border-color: ${({ theme }) => theme.colors.primary}; }
`

const FileDropZone = styled.label<{ $hasFile: boolean; $error?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px 16px;
  border: 2px dashed ${({ $hasFile, $error, theme }) =>
    $error ? theme.colors.action : $hasFile ? theme.colors.positive : theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ $hasFile, theme }) => $hasFile ? `${theme.colors.positive}14` : 'transparent'};
  cursor: pointer;
  text-align: center;
  transition: all 0.15s;
  &:hover { border-color: ${({ theme }) => theme.colors.primary}; }
`

const FileText = styled.span<{ $muted?: boolean }>`
  font-size: ${({ $muted }) => $muted ? '0.75rem' : '0.875rem'};
  color: ${({ $muted, theme }) => $muted ? theme.colors.muted : theme.colors.text};
  font-weight: ${({ $muted }) => $muted ? 400 : 500};
`

const ErrorMsg = styled.p`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.action};
`

// ── DocUpload ─────────────────────────────────────────────────────────────────

interface DocUploadProps {
  label: string
  hint?: string
  required?: boolean
  value: string | null
  onChange: (key: string | null) => void
}

function DocUpload({ label, hint, required, value, onChange }: DocUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')

  async function handleFile(file: File) {
    setError('')
    const problem = claimDocError(file.type, file.size)
    if (problem) { setError(problem); return }

    setUploading(true)
    setFileName(file.name)
    try {
      const form = new FormData()
      form.append('file', file)
      const { data } = await api.post<{ key: string }>(CLAIM_DOC_UPLOAD_PATH, form)
      onChange(data.key)
    } catch {
      setError(CLAIM_COPY.uploadFailed)
      setFileName('')
      onChange(null)
    } finally {
      setUploading(false)
    }
  }

  return (
    <Field>
      <Label>
        {label}
        {required && <Required> *</Required>}
      </Label>
      {hint && <Hint>{hint}</Hint>}
      <FileDropZone $hasFile={!!value} $error={!!error} onClick={() => inputRef.current?.click()}>
        {uploading ? (
          <FileText $muted>{CLAIM_COPY.uploading}</FileText>
        ) : value ? (
          <>
            <FileText>✓ {fileName || CLAIM_COPY.sent}</FileText>
            <FileText $muted>{CLAIM_COPY.replace}</FileText>
          </>
        ) : (
          <>
            <FileText>{CLAIM_COPY.pick}</FileText>
            <FileText $muted>{CLAIM_COPY.formats}</FileText>
          </>
        )}
      </FileDropZone>
      <input
        ref={inputRef}
        type="file"
        accept={CLAIM_DOC_TYPES.join(',')}
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />
      {error && <ErrorMsg>{error}</ErrorMsg>}
    </Field>
  )
}

// ── Componente ────────────────────────────────────────────────────────────────

export function ClaimProfile() {
  const { type, id } = useParams<{ type: OrgType; id: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const isPolitician = type === 'politico'
  const claimKind = isPolitician ? 'politicians' as const : 'entities' as const
  const profilePath  = `/${type}/${id}`

  // Busca dados do perfil para exibir no card
  const { data: profile, isLoading: loadingProfile } = useQuery<any>({
    queryKey: ['profile-for-claim', type, id],
    queryFn: () =>
      api.get(`/${isPolitician ? 'politicians' : 'entities'}/${id}`).then((r) => r.data),
    enabled: !!id,
  })

  const [selfieWithId, setSelfieWithId] = useState<string | null>(null)
  const [secondDoc, setSecondDoc] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [success, setSuccess] = useState(false)

  const mutation = useMutation({
    mutationFn: () =>
      // Mesmo corpo do celular (packages/shared-types/src/org-admin.ts).
      api.post('/registration-requests', claimRequestBody(claimKind, id!, { selfieWithId, secondDoc }, note)).then((r) => r.data),
    onSuccess: () => setSuccess(true),
  })

  if (!user) {
    return (
      <Page>
        <Navbar />
        <Content>
          <BackLink to={profilePath}>← {CLAIM_COPY.back}</BackLink>
          <InfoBox $variant="error">
            {CLAIM_COPY.loginNeeded}{' '}
            <Link to={`/entrar?redirect=/reivindicar/${type}/${id}`}>{CLAIM_COPY.login}</Link>
          </InfoBox>
        </Content>
      </Page>
    )
  }

  if (success) {
    return (
      <Page>
        <Navbar />
        <Content>
          <InfoBox $variant="success">
            ✓ {CLAIM_COPY.success}
          </InfoBox>
          <div style={{ marginTop: 16 }}>
            <Button variant="outline" as={Link as any} to="/minhas-solicitacoes">
              Ver minhas solicitações
            </Button>
          </div>
        </Content>
      </Page>
    )
  }

  const profileName = profile
    ? (isPolitician ? profile.name : profile.legalName)
    : '…'

  const profileMeta = profile
    ? isPolitician
      ? `${profile.office} · ${profile.party?.abbreviation} · ${profile.state}`
      : `${ENTITY_TYPE_LABELS[profile.type] ?? profile.type} · ${[profile.city, profile.state].filter(Boolean).join(', ')}`
    : ''

  return (
    <Page>
      <Navbar />
      <Content>
        <BackLink to={profilePath}>← {CLAIM_COPY.back}</BackLink>
        <PageTitle>{CLAIM_COPY.title}</PageTitle>
        <PageDesc>
          {CLAIM_COPY.description(claimKind)}
        </PageDesc>

        {/* Card do perfil que está sendo reivindicado */}
        <ProfileCard>
          <ProfileName>{loadingProfile ? '…' : profileName}</ProfileName>
          <ProfileMeta>{loadingProfile ? '' : profileMeta}</ProfileMeta>
        </ProfileCard>

        <Card>
          <InfoBox $variant="info">
            {CLAIM_COPY.secure}
          </InfoBox>

          <SectionTitle>{CLAIM_COPY.docsTitle}</SectionTitle>

          <DocUpload
            label={CLAIM_COPY.selfieLabel}
            hint={CLAIM_COPY.selfieHint}
            required
            value={selfieWithId}
            onChange={setSelfieWithId}
          />

          <DocUpload
            label={CLAIM_COPY.secondDocLabel(claimKind)}
            hint={CLAIM_COPY.secondDocHint(claimKind)}
            value={secondDoc}
            onChange={setSecondDoc}
          />

          <Field>
            <Label>{CLAIM_COPY.noteLabel} <Optional>{CLAIM_COPY.noteOptional}</Optional></Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={CLAIM_NOTE_MAX}
              placeholder={CLAIM_COPY.notePlaceholder}
            />
          </Field>

          {mutation.isError && (
            <ErrorMsg>
              {(mutation.error as any)?.response?.data?.message ?? CLAIM_COPY.submitFailed}
            </ErrorMsg>
          )}

          <Button
            variant="action"
            fullWidth
            disabled={!selfieWithId || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? CLAIM_COPY.submitting : CLAIM_COPY.submit}
          </Button>
        </Card>
      </Content>
    </Page>
  )
}
