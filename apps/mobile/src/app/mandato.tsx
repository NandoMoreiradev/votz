import { useState } from 'react'
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import ShieldCheck from 'lucide-react-native/icons/shield-check'
import Tag from 'lucide-react-native/icons/tag'
import UserCheck from 'lucide-react-native/icons/user-check'
import X from 'lucide-react-native/icons/x'
import { Screen, Toolbar } from '../components/screen'
import { Button, Card, State, TabStrip } from '../components/ui'
import { statusLabels } from '../components/content-row'
import {
  MandateAccountabilityPanel,
  MandateAlertsPanel,
  MandateTemplatesPanel,
} from '../components/mandate-panels'
import {
  useAddOrgNote,
  useAddOrgTag,
  useAssignMandateReport,
  useDeleteOrgTag,
  useMandateInbox,
  useMandateMembers,
  useMandateOrgTags,
  type MandateInboxItem,
  type MandateMemberItem,
  type MandateSortBy,
} from '../hooks/use-politician-tools'
import { errorMessage } from '../lib/api'
import { useSession } from '../lib/session'
import { useAppTheme } from '../theme-context'

type SectionTab = 'inbox' | 'avocados' | 'convocados' | 'alerts' | 'templates' | 'accountability'
type FilterTab = 'all' | 'unanswered' | 'advocated'

const SECTION_TABS: readonly { value: SectionTab; label: string }[] = [
  { value: 'inbox', label: 'Caixa' },
  { value: 'avocados', label: 'Avocados' },
  { value: 'convocados', label: 'Convocados' },
  { value: 'alerts', label: 'Alertas' },
  { value: 'templates', label: 'Modelos' },
  { value: 'accountability', label: 'Prestação' },
]

const FILTER_TABS: readonly { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'unanswered', label: 'Sem resposta' },
  { value: 'advocated', label: 'Só avocados' },
]

const SORT_CYCLE: readonly MandateSortBy[] = ['pressure', 'promised_asc', 'recent', 'oldest']
const SORT_LABELS: Record<MandateSortBy, string> = {
  pressure: 'Maior pressão',
  promised_asc: 'Prazo prometido',
  recent: 'Mais recentes',
  oldest: 'Mais antigos',
}

function MandateReportCard({
  item,
  members,
}: {
  item: MandateInboxItem
  members: MandateMemberItem[]
}) {
  const { colors, theme } = useAppTheme()
  const addTag = useAddOrgTag()
  const deleteTag = useDeleteOrgTag()
  const addNote = useAddOrgNote()
  const assignMut = useAssignMandateReport()

  const [expanded, setExpanded] = useState(false)
  const [pickingAssignee, setPickingAssignee] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [noteInput, setNoteInput] = useState('')

  const tags = item.internalTags ?? []
  const notes = item.internalNotes ?? []
  const promisedDate = item.promisedFor ? new Date(item.promisedFor) : null
  const isPromisedOverdue =
    Boolean(promisedDate) &&
    promisedDate!.getTime() < Date.now() &&
    item.status !== 'RESOLVED' &&
    item.status !== 'ARCHIVED'

  return (
    <Card>
      <Pressable onPress={() => router.push({ pathname: '/report/[id]', params: { id: item.id } })} style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <Text style={{ fontFamily: theme.fonts.medium, fontSize: 11, color: colors.primary }}>
              #{item.protocol}
            </Text>
            <Text style={{ fontFamily: theme.fonts.medium, fontSize: 11, color: colors.action }}>
              {statusLabels[item.status] ?? item.status} · Pressão {Math.round(item.pressureScore)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {item.advocatedByMe && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={13} color={colors.positive} />
                <Text style={{ fontFamily: theme.fonts.medium, fontSize: 11, color: colors.positive }}>Avocado</Text>
              </View>
            )}
            {item.invitedToMe && !item.advocatedByMe && (
              <Text style={{ fontFamily: theme.fonts.medium, fontSize: 11, color: colors.action }}>Convocado</Text>
            )}
          </View>
        </View>
        {promisedDate && (
          <Text
            style={{
              fontFamily: theme.fonts.medium,
              fontSize: 11,
              color: isPromisedOverdue ? colors.action : colors.muted,
            }}
          >
            {isPromisedOverdue ? 'Prazo prometido vencido: ' : 'Prazo prometido: '}
            {promisedDate.toLocaleDateString('pt-BR')}
          </Text>
        )}
        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 16, color: colors.primary }}>{item.title}</Text>
        <Text style={{ fontFamily: theme.fonts.body, fontSize: 12, color: colors.muted }}>
          {[item.neighborhood, item.city, item.state].filter(Boolean).join(', ') || 'Pauta geral'} · {item.supportCount} apoios · {item.commentsCount} comentários
        </Text>
      </Pressable>

      {members.length > 0 && (
        <>
          <Pressable
            onPress={() => setPickingAssignee((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 2 }}
          >
            <UserCheck size={13} color={colors.action} />
            <Text style={{ fontFamily: theme.fonts.medium, fontSize: 12, color: colors.action }}>
              {item.assignment?.assignee?.name
                ? `Responsável: ${item.assignment.assignee.name} (alterar)`
                : 'Atribuir responsável'}
            </Text>
          </Pressable>
          {pickingAssignee && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 4 }}>
              <Pressable
                onPress={() =>
                  assignMut.mutate({ reportId: item.id, assigneeUserId: null }, { onSuccess: () => setPickingAssignee(false) })
                }
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.soft,
                }}
              >
                <Text style={{ fontFamily: theme.fonts.medium, fontSize: 12, color: colors.muted }}>Sem responsável</Text>
              </Pressable>
              {members.map((m) => {
                const selected = item.assignment?.assignee?.id === m.userId
                return (
                  <Pressable
                    key={m.userId}
                    onPress={() =>
                      assignMut.mutate({ reportId: item.id, assigneeUserId: m.userId }, { onSuccess: () => setPickingAssignee(false) })
                    }
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: selected ? colors.action : colors.border,
                      backgroundColor: selected ? colors.tint : colors.soft,
                    }}
                  >
                    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 12, color: colors.primary }}>
                      {m.name || 'Membro'}
                    </Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          )}
        </>
      )}

      {tags.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {tags.map((t) => (
            <View
              key={t.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 99,
                backgroundColor: colors.soft,
                borderWidth: 0.5,
                borderColor: colors.border,
              }}
            >
              <Text style={{ fontFamily: theme.fonts.medium, fontSize: 11, color: colors.primary }}>#{t.label}</Text>
              <Pressable onPress={() => deleteTag.mutate({ reportId: item.id, tagId: t.id })}>
                <X size={12} color={colors.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Pressable
        onPress={() => setExpanded((v) => !v)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 2 }}
      >
        <Tag size={13} color={colors.muted} />
        <Text style={{ fontFamily: theme.fonts.medium, fontSize: 12, color: colors.muted }}>
          {expanded ? 'Ocultar tags e notas internas' : `Tags e notas internas (${tags.length + notes.length})`}
        </Text>
      </Pressable>

      {expanded && (
        <View style={{ gap: 8, paddingTop: 6, borderTopWidth: 0.5, borderTopColor: colors.border }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={tagInput}
              onChangeText={setTagInput}
              placeholder="Nova tag (ex.: Urgente)"
              placeholderTextColor={colors.muted}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 8,
                fontSize: 13,
                color: colors.text,
                backgroundColor: colors.background,
              }}
            />
            <Button
              title="Tag"
              secondary
              disabled={tagInput.trim().length < 2 || addTag.isPending}
              onPress={() =>
                addTag.mutate(
                  { reportId: item.id, label: tagInput.trim() },
                  { onSuccess: () => setTagInput('') },
                )
              }
            />
          </View>

          {notes.map((n) => (
            <View key={n.id} style={{ backgroundColor: colors.soft, padding: 8, borderRadius: 8 }}>
              <Text style={{ fontFamily: theme.fonts.body, fontSize: 12, color: colors.text }}>{n.content}</Text>
            </View>
          ))}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={noteInput}
              onChangeText={setNoteInput}
              placeholder="Nota interna da equipe…"
              placeholderTextColor={colors.muted}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 8,
                fontSize: 13,
                color: colors.text,
                backgroundColor: colors.background,
              }}
            />
            <Button
              title="Salvar"
              secondary
              disabled={noteInput.trim().length < 2 || addNote.isPending}
              onPress={() =>
                addNote.mutate(
                  { reportId: item.id, content: noteInput.trim() },
                  { onSuccess: () => setNoteInput('') },
                )
              }
            />
          </View>
        </View>
      )}
    </Card>
  )
}

export default function MandatoScreen() {
  const { colors, theme } = useAppTheme()
  const activeContext = useSession((s) => s.activeContext)
  const canOperate = activeContext?.type === 'POLITICIAN' || activeContext?.type === 'ENTITY'

  const [section, setSection] = useState<SectionTab>('inbox')
  const [tab, setTab] = useState<FilterTab>('all')
  const [sortBy, setSortBy] = useState<MandateSortBy>('pressure')
  const [searchQ, setSearchQ] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('ALL')

  const isQueueSection = section === 'inbox' || section === 'avocados' || section === 'convocados'

  const query = useMandateInbox(
    {
      q: searchQ || undefined,
      onlyUnanswered: section === 'inbox' && tab === 'unanswered',
      onlyAdvocated: section === 'avocados' || (section === 'inbox' && tab === 'advocated'),
      onlyInvited: section === 'convocados',
      tag: tagFilter || undefined,
      assignee: assigneeFilter !== 'ALL' ? assigneeFilter : undefined,
      sortBy,
    },
    canOperate && isQueueSection,
  )
  const orgTags = useMandateOrgTags(canOperate && isQueueSection)
  const members = useMandateMembers(canOperate && isQueueSection)

  if (!canOperate) {
    return (
      <Screen>
        <Toolbar title="Portal do Mandato" back />
        <State
          title="Perfil institucional necessário"
          description="Ative seu perfil de político ou entidade em Perfil → Atuar como para acessar o Portal do Mandato."
        />
      </Screen>
    )
  }

  const kpis = query.data?.kpis
  const nextSort = () => {
    const idx = SORT_CYCLE.indexOf(sortBy)
    setSortBy(SORT_CYCLE[(idx + 1) % SORT_CYCLE.length]!)
  }

  return (
    <Screen>
      <Toolbar title="Portal do Mandato" back />
      <TabStrip tabs={SECTION_TABS} value={section} onChange={setSection} />

      {!isQueueSection ? (
        <ScrollView
          style={{ flex: 1, backgroundColor: colors.soft }}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
        >
          {section === 'alerts' && <MandateAlertsPanel />}
          {section === 'templates' && <MandateTemplatesPanel />}
          {section === 'accountability' && <MandateAccountabilityPanel />}
        </ScrollView>
      ) : (
        <>
          {section === 'inbox' && <TabStrip tabs={FILTER_TABS} value={tab} onChange={setTab} />}
          <FlatList
            style={{ flex: 1, backgroundColor: colors.soft }}
            contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40, flexGrow: 1 }}
            data={query.data?.items ?? []}
            keyExtractor={(item) => item.id}
            refreshing={query.isRefetching}
            onRefresh={() => {
              void query.refetch()
            }}
            ListHeaderComponent={
              <View style={{ gap: 10 }}>
                {kpis && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {[
                      { label: 'Sem resposta', value: kpis.unansweredCount, sub: '' },
                      {
                        label: 'Avocados',
                        value: kpis.advocatedInProgressCount,
                        sub: kpis.advocatedOverdueCount ? `${kpis.advocatedOverdueCount} vencido(s)` : '',
                      },
                      { label: 'Convocados', value: kpis.invitedPendingCount ?? 0, sub: '' },
                      { label: 'Resolvidos (mês)', value: kpis.resolvedThisMonthCount, sub: '' },
                    ].map((k) => (
                      <Card key={k.label} style={{ flex: 1, minWidth: 130, gap: 2, padding: 10 }}>
                        <Text style={{ fontFamily: theme.fonts.heading, fontSize: 18, color: colors.primary }}>{k.value}</Text>
                        <Text style={{ fontFamily: theme.fonts.body, fontSize: 11, color: colors.muted }}>{k.label}</Text>
                        {!!k.sub && (
                          <Text style={{ fontFamily: theme.fonts.medium, fontSize: 10, color: colors.action }}>{k.sub}</Text>
                        )}
                      </Card>
                    ))}
                  </View>
                )}

                <TextInput
                  value={searchQ}
                  onChangeText={setSearchQ}
                  placeholder="Buscar por protocolo (#VTZ-...), título ou bairro…"
                  placeholderTextColor={colors.muted}
                  style={{
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    fontSize: 13,
                    color: colors.text,
                    backgroundColor: colors.surface,
                  }}
                />

                {(orgTags.data?.items?.length ?? 0) > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                    <Pressable
                      onPress={() => setTagFilter('')}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: !tagFilter ? colors.action : colors.border,
                        backgroundColor: !tagFilter ? colors.tint : colors.surface,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontFamily: theme.fonts.medium, color: !tagFilter ? colors.action : colors.muted }}>
                        Todas tags
                      </Text>
                    </Pressable>
                    {(orgTags.data?.items ?? []).map((t) => {
                      const active = tagFilter === t.label
                      return (
                        <Pressable
                          key={t.label}
                          onPress={() => setTagFilter(active ? '' : t.label)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 14,
                            borderWidth: 1,
                            borderColor: active ? colors.action : colors.border,
                            backgroundColor: active ? colors.tint : colors.surface,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontFamily: theme.fonts.medium, color: active ? colors.action : colors.primary }}>
                            #{t.label}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </ScrollView>
                )}

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {[
                    { id: 'ALL', label: 'Todos responsáveis' },
                    { id: 'MINE', label: 'Atribuídos a mim' },
                    { id: 'UNASSIGNED', label: 'Sem responsável' },
                    ...(members.data ?? []).map((m) => ({ id: m.userId, label: m.name || 'Membro' })),
                  ].map((opt) => {
                    const active = assigneeFilter === opt.id
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => setAssigneeFilter(opt.id)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 14,
                          borderWidth: 1,
                          borderColor: active ? colors.action : colors.border,
                          backgroundColor: active ? colors.tint : colors.surface,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontFamily: theme.fonts.medium, color: active ? colors.action : colors.muted }}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    )
                  })}
                </ScrollView>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: theme.fonts.body, fontSize: 12, color: colors.muted }}>
                    {query.data?.territory ? `Território: ${query.data.territory.state}` : ''}
                  </Text>
                  <Pressable onPress={nextSort}>
                    <Text style={{ fontFamily: theme.fonts.medium, fontSize: 12, color: colors.action }}>
                      Ordenar: {SORT_LABELS[sortBy]}
                    </Text>
                  </Pressable>
                </View>
              </View>
            }
            renderItem={({ item }) => <MandateReportCard item={item} members={members.data ?? []} />}
            ListEmptyComponent={
              <State
                loading={query.isPending}
                title={
                  query.isPending
                    ? 'Carregando caixa do mandato…'
                    : query.isError
                      ? 'Não foi possível carregar'
                      : section === 'avocados'
                        ? 'Nenhum relato avocado neste filtro'
                        : section === 'convocados'
                          ? 'Nenhuma convocação neste filtro'
                          : 'Nenhum relato neste filtro'
                }
                description={query.isError ? errorMessage(query.error) : undefined}
                retry={query.isError ? () => { void query.refetch() } : undefined}
              />
            }
          />
        </>
      )}
    </Screen>
  )
}
