import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common'
import {
  EventType,
  MembershipStatus,
  NotificationType,
  OrgPermission,
  OrgType,
  Prisma,
  ReportStatus,
  WebhookEventType,
} from '@prisma/client'
import {
  ArchiveReason as SharedArchiveReason,
  formatReportProtocol,
  hasFeature,
  parseProtocolNumberQuery,
} from '@votz/shared-types'
import { toSaoPauloDateString } from '../analytics/analytics.constants'
import { resolvePoliticianTerritory } from '../analytics/analytics.scope'
import { ActingUser, requireActingOrg } from '../auth/acting-org'
import { planRequiredException } from '../auth/plan-errors'
import { recordOrgAudit } from '../common/audit/org-audit'
import { NotificationsService } from '../notifications/notifications.service'
import { PrismaService } from '../prisma/prisma.service'
import { ShareCardsService } from '../share-cards/share-cards.service'
import { WebhooksService } from '../webhooks/webhooks.service'
import {
  AssignMandateReportDto,
  MandateInboxQueryDto,
  QuickRespondDto,
  UpdateMandateGoalDto,
  UpdateOnboardingDto,
} from './dto/mandate.dto'
import { MandateTemplatesService } from './mandate-templates.service'
import { WeeklyDigestService } from './weekly-digest.service'
import { ReportLifecycleService } from '../report-lifecycle/report-lifecycle.service'
import { UpdatableStatus } from '../reports/dto/update-status.dto'

const OPEN_STATUSES: ReportStatus[] = [
  ReportStatus.OPEN,
  ReportStatus.UNDER_REVIEW,
  ReportStatus.IN_PROGRESS,
]

@Injectable()
export class MandateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly templates: MandateTemplatesService,
    private readonly digest: WeeklyDigestService,
    private readonly lifecycle: ReportLifecycleService,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly webhooks?: WebhooksService,
    @Optional() private readonly shareCards?: ShareCardsService,
  ) {}

  private async resolveMandateContext(user: ActingUser, permission: OrgPermission) {
    const acting = await requireActingOrg(
      this.prisma,
      user,
      ['POLITICIAN', 'ENTITY'],
      permission,
    )

    if (acting.orgType === 'POLITICIAN') {
      const pol = await this.prisma.politician.findUnique({
        where: { id: acting.orgId },
        select: {
          id: true,
          name: true,
          office: true,
          state: true,
          city: true,
          plan: true,
          mandatometer: true,
        },
      })
      if (!pol) throw new NotFoundException('Mandato não encontrado')
      const territory = resolvePoliticianTerritory({
        office: pol.office,
        state: pol.state,
        city: pol.city,
      })
      return {
        orgType: OrgType.POLITICIAN,
        orgPlanType: 'POLITICIAN' as const,
        orgId: pol.id,
        orgName: pol.name,
        plan: pol.plan,
        territory,
        hasCityAndState: Boolean(pol.state && pol.city),
        mandatometer: (pol.mandatometer as Record<string, number> | null) ?? {},
      }
    }

    const entity = await this.prisma.entity.findUnique({
      where: { id: acting.orgId },
      select: { id: true, legalName: true, state: true, city: true, plan: true },
    })
    if (!entity) throw new NotFoundException('Entidade não encontrada')

    const territory = resolvePoliticianTerritory({
      office: 'Prefeito',
      state: entity.state ?? 'BR',
      city: entity.city ?? '',
    })

    return {
      orgType: OrgType.ENTITY,
      orgPlanType: 'ENTITY' as const,
      orgId: entity.id,
      orgName: entity.legalName,
      plan: entity.plan,
      territory,
      hasCityAndState: Boolean(entity.state && entity.city),
      mandatometer: {},
    }
  }

  private buildTerritoryWhere(
    territory: ReturnType<typeof resolvePoliticianTerritory>,
  ): Prisma.ReportWhereInput {
    const where: Prisma.ReportWhereInput = {
      state: territory.state,
      // Relato oculto pela moderação não entra na caixa nem recebe ações.
      moderationStatus: { not: 'HIDDEN' },
    }
    if (territory.cityKey) {
      where.cityKey = territory.cityKey
    }
    return where
  }

  async getInbox(user: ActingUser, query: MandateInboxQueryDto) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.VIEW_ANALYTICS)

    // "onlyAdvocated" e "onlyInvited" são liberados para todos os planos (gestão básica de compromissos e convocações).
    const hasAdvancedFilter = Boolean(
      query.category ||
        query.cell7 ||
        query.stalledDays ||
        query.onlyUnanswered,
    )
    const fullAnalyticsEnabled = hasFeature(ctx.orgPlanType, ctx.plan, 'analytics_full')
    if (hasAdvancedFilter && !fullAnalyticsEnabled) {
      throw planRequiredException(ctx.orgPlanType, 'analytics_full')
    }

    const baseTerritoryWhere = this.buildTerritoryWhere(ctx.territory)
    const orgScopeAdvocacy: Prisma.ReportWhereInput = {
      advocacies: { some: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null } },
    }
    const orgScopeInvitation: Prisma.ReportWhereInput = {
      invitations: { some: { orgType: ctx.orgType, orgId: ctx.orgId } },
    }

    const andClauses: Prisma.ReportWhereInput[] = [
      { moderationStatus: { not: 'HIDDEN' } },
    ]

    if (query.onlyAdvocated) {
      andClauses.push(orgScopeAdvocacy)
    } else if (query.onlyInvited) {
      andClauses.push(orgScopeInvitation)
    } else {
      andClauses.push({
        OR: [baseTerritoryWhere, orgScopeAdvocacy, orgScopeInvitation],
      })
    }

    if (query.onlyAdvocated && query.onlyInvited) {
      andClauses.push(orgScopeInvitation)
    }

    if (query.status) {
      andClauses.push({ status: query.status })
    }
    if (query.q?.trim()) {
      const q = query.q.trim()
      const protocolNum = parseProtocolNumberQuery(q)
      andClauses.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { neighborhood: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          ...(protocolNum ? [{ protocolNumber: protocolNum }] : []),
        ],
      })
    }
    if (query.category) {
      andClauses.push({ category: query.category })
    }
    if (query.cell7) {
      andClauses.push({ cell7: query.cell7 })
    }
    if (query.stalledDays) {
      const cutoff = new Date(Date.now() - query.stalledDays * 24 * 60 * 60 * 1000)
      andClauses.push({ status: query.status ?? { in: OPEN_STATUSES } })
      andClauses.push({ updatedAt: { lt: cutoff } })
    }
    if (query.onlyUnanswered) {
      andClauses.push({ firstResponseAt: null })
      andClauses.push({ status: query.status ?? { in: OPEN_STATUSES } })
    }
    if (query.tag?.trim()) {
      andClauses.push({
        orgTags: { some: { orgType: ctx.orgType, orgId: ctx.orgId, label: query.tag.trim() } },
      })
    }
    if (query.assignee === 'MINE') {
      andClauses.push({
        assignments: {
          some: { orgType: ctx.orgType, orgId: ctx.orgId, active: true, assigneeUserId: user.id },
        },
      })
    } else if (query.assignee === 'UNASSIGNED') {
      andClauses.push({
        assignments: {
          none: { orgType: ctx.orgType, orgId: ctx.orgId, active: true },
        },
      })
    } else if (query.assignee && query.assignee !== 'ALL') {
      andClauses.push({
        assignments: {
          some: {
            orgType: ctx.orgType,
            orgId: ctx.orgId,
            active: true,
            assigneeUserId: query.assignee,
          },
        },
      })
    }

    const where: Prisma.ReportWhereInput = { AND: andClauses }

    const page = query.page ?? 1
    const limit = query.limit ?? 20
    const skip = (page - 1) * limit

    const reportSelect = {
      id: true,
      protocolNumber: true,
      title: true,
      description: true,
      category: true,
      status: true,
      state: true,
      city: true,
      neighborhood: true,
      cell7: true,
      pressureScore: true,
      firstResponseAt: true,
      resolvedAt: true,
      createdAt: true,
      updatedAt: true,
      recipientType: true,
      recipientId: true,
      // NUNCA expor authorId / author / PII de cidadão
      _count: { select: { votes: { where: { type: 'SUPPORT' as const } }, comments: true } },
      advocacies: {
        where: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null },
        select: { id: true, promisedFor: true, createdAt: true },
      },
      invitations: {
        where: { orgType: ctx.orgType, orgId: ctx.orgId },
        select: { id: true, createdAt: true },
      },
      assignments: {
        where: { orgType: ctx.orgType, orgId: ctx.orgId, active: true },
        take: 1,
        select: { id: true, assigneeUserId: true, note: true, createdAt: true },
      },
      timeline: {
        where: {
          type: { in: [EventType.RESPONDED, EventType.STATUS_CHANGED, EventType.RESOLVED, EventType.UPDATE] },
        },
        orderBy: { createdAt: 'desc' as const },
        take: 5,
        select: {
          id: true,
          type: true,
          content: true,
          metadata: true,
          createdAt: true,
        },
      },
    }

    const orderBy: Prisma.ReportOrderByWithRelationInput[] =
      query.sortBy === 'oldest'
        ? [{ createdAt: 'asc' }, { pressureScore: 'desc' }]
        : query.sortBy === 'recent'
          ? [{ createdAt: 'desc' }]
          : [{ pressureScore: 'desc' }, { createdAt: 'asc' }]

    const now = new Date()
    const todaySp = toSaoPauloDateString(now)
    const monthStart = new Date(`${todaySp.slice(0, 7)}-01T03:00:00.000Z`)

    const usePromisedSort =
      query.sortBy === 'promised_asc' && Boolean(this.prisma.reportAdvocacy?.findMany)

    const [
      settings,
      total,
      reports,
      unansweredCount,
      advocatedInProgressCount,
      advocatedOverdueCount,
      invitedPendingCount,
      resolvedThisMonthCount,
    ] = await Promise.all([
      this.digest.getOrInitSettings(ctx.orgType, ctx.orgId),
      usePromisedSort
        ? this.prisma.reportAdvocacy.count({
            where: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null, report: where },
          })
        : this.prisma.report.count({ where }),
      usePromisedSort
        ? this.prisma.reportAdvocacy
            .findMany({
              where: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null, report: where },
              orderBy: [{ promisedFor: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
              skip,
              take: limit,
              select: { report: { select: reportSelect } },
            })
            .then((rows) => rows.map((row) => row.report))
        : this.prisma.report.findMany({
            where,
            orderBy,
            skip,
            take: limit,
            select: reportSelect,
          }),
      this.prisma.report.count({
        where: {
          ...baseTerritoryWhere,
          status: { in: OPEN_STATUSES },
          firstResponseAt: null,
        },
      }),
      this.prisma.report.count({
        where: {
          moderationStatus: { not: 'HIDDEN' },
          status: { in: [...OPEN_STATUSES, ReportStatus.DISPUTED] },
          advocacies: { some: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null } },
        },
      }),
      this.prisma.report.count({
        where: {
          moderationStatus: { not: 'HIDDEN' },
          status: { in: [...OPEN_STATUSES, ReportStatus.DISPUTED] },
          advocacies: {
            some: {
              orgType: ctx.orgType,
              orgId: ctx.orgId,
              closedAt: null,
              promisedFor: { lt: now },
            },
          },
        },
      }),
      this.prisma.report.count({
        where: {
          moderationStatus: { not: 'HIDDEN' },
          status: { in: [...OPEN_STATUSES, ReportStatus.DISPUTED] },
          invitations: { some: { orgType: ctx.orgType, orgId: ctx.orgId } },
          advocacies: { none: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null } },
        },
      }),
      this.prisma.report.count({
        where: {
          ...baseTerritoryWhere,
          status: ReportStatus.RESOLVED,
          resolvedAt: { gte: monthStart },
        },
      }),
    ])

    const reportIds = reports.map((r) => r.id)
    const assigneeIds = Array.from(
      new Set(
        reports
          .map((r) => r.assignments?.[0]?.assigneeUserId)
          .filter((id): id is string => Boolean(id)),
      ),
    )

    const [tags, notes, assignees] = await Promise.all([
      reportIds.length > 0
        ? this.prisma.orgReportTag.findMany({
            where: { orgType: ctx.orgType, orgId: ctx.orgId, reportId: { in: reportIds } },
            orderBy: { createdAt: 'asc' },
          })
        : Promise.resolve([]),
      reportIds.length > 0
        ? this.prisma.orgReportNote.findMany({
            where: { orgType: ctx.orgType, orgId: ctx.orgId, reportId: { in: reportIds } },
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
      assigneeIds.length > 0
        ? this.prisma.user.findMany({
            where: { id: { in: assigneeIds } },
            select: { id: true, name: true, avatarUrl: true },
          })
        : Promise.resolve([]),
    ])

    const assigneeMap = new Map(assignees.map((u) => [u.id, u]))

    const tagsByReport = new Map<string, typeof tags>()
    for (const tag of tags) {
      const list = tagsByReport.get(tag.reportId) ?? []
      list.push(tag)
      tagsByReport.set(tag.reportId, list)
    }

    const notesByReport = new Map<string, typeof notes>()
    for (const note of notes) {
      const list = notesByReport.get(note.reportId) ?? []
      list.push(note)
      notesByReport.set(note.reportId, list)
    }

    const items = reports.map((r) => {
      const activeAdvocacy = r.advocacies?.[0] ?? null
      const advocatedByMe = Boolean(activeAdvocacy)
      const invitedToMe = (r.invitations?.length ?? 0) > 0
      const isRecipient = r.recipientType === ctx.orgType && r.recipientId === ctx.orgId
      const activeAssign = r.assignments?.[0] ?? null
      const assigneeUser = activeAssign?.assigneeUserId
        ? assigneeMap.get(activeAssign.assigneeUserId) ?? null
        : null

      return {
        id: r.id,
        protocolNumber: r.protocolNumber,
        protocol: formatReportProtocol(r.protocolNumber, r.createdAt, r.id),
        title: r.title,
        description: r.description,
        category: r.category,
        status: r.status,
        state: r.state,
        city: r.city,
        neighborhood: r.neighborhood,
        cell7: r.cell7,
        pressureScore: r.pressureScore,
        firstResponseAt: r.firstResponseAt,
        resolvedAt: r.resolvedAt,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        supportCount: r._count.votes,
        commentsCount: r._count.comments,
        advocatedByMe,
        promisedFor: activeAdvocacy?.promisedFor ?? null,
        advocatedAt: activeAdvocacy?.createdAt ?? null,
        invitedToMe,
        isRecipient,
        assignment: activeAssign
          ? {
              id: activeAssign.id,
              assignee: assigneeUser,
              note: activeAssign.note,
              createdAt: activeAssign.createdAt,
            }
          : null,
        internalTags: tagsByReport.get(r.id) ?? [],
        internalNotes: notesByReport.get(r.id) ?? [],
        recentTimeline: r.timeline,
      }
    })

    return {
      kpis: {
        unansweredCount,
        advocatedInProgressCount,
        advocatedOverdueCount,
        invitedPendingCount,
        resolvedThisMonthCount,
        monthlyGoal: settings.monthlyGoal,
      },
      capabilities: {
        advancedFilters: fullAnalyticsEnabled,
        editableGoal: fullAnalyticsEnabled,
        replyTemplates: hasFeature(ctx.orgPlanType, ctx.plan, 'reply_templates'),
      },
      territory: {
        state: ctx.territory.state,
        cityKey: ctx.territory.cityKey,
        level: ctx.territory.territoryLevel,
      },
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    }
  }

  async listOrgTags(user: ActingUser) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.VIEW_ANALYTICS)
    const rows = await this.prisma.orgReportTag.findMany({
      where: { orgType: ctx.orgType, orgId: ctx.orgId },
      select: { label: true, color: true },
      distinct: ['label'],
      orderBy: { label: 'asc' },
    })
    return { items: rows }
  }

  async listAssignableMembers(user: ActingUser) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.VIEW_ANALYTICS)
    const members = await this.prisma.orgMembership.findMany({
      where: { orgType: ctx.orgType, orgId: ctx.orgId, status: MembershipStatus.ACTIVE },
      select: {
        userId: true,
        user: { select: { id: true, name: true, avatarUrl: true } },
        role: { select: { id: true, name: true, permissions: true } },
      },
      orderBy: { createdAt: 'asc' },
    })
    return members.map((m) => ({
      userId: m.userId,
      name: m.user.name,
      avatarUrl: m.user.avatarUrl,
      roleName: m.role.name,
      canRespond: m.role.permissions.includes(OrgPermission.RESPOND_REPORTS),
      canAssign: m.role.permissions.includes(OrgPermission.ASSIGN_REPORTS),
    }))
  }

  async assignReport(user: ActingUser, reportId: string, dto: AssignMandateReportDto) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.ASSIGN_REPORTS)
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true, title: true, moderationStatus: true },
    })
    if (!report || report.moderationStatus === 'HIDDEN') {
      throw new NotFoundException('Relato não encontrado.')
    }

    const assigneeUserId = dto.assigneeUserId ?? null
    if (assigneeUserId) {
      const membership = await this.prisma.orgMembership.findFirst({
        where: {
          orgType: ctx.orgType,
          orgId: ctx.orgId,
          userId: assigneeUserId,
          status: MembershipStatus.ACTIVE,
        },
        select: { userId: true },
      })
      if (!membership) {
        throw new BadRequestException('O usuário selecionado não é um membro ativo desta organização.')
      }
    }

    const now = new Date()
    const cleanNote = dto.note?.trim() || null

    await this.prisma.$transaction(async (tx) => {
      await tx.orgReportAssignment.updateMany({
        where: { orgType: ctx.orgType, orgId: ctx.orgId, reportId, active: true },
        data: { active: false, endedAt: now },
      })
      if (assigneeUserId) {
        await tx.orgReportAssignment.create({
          data: {
            orgType: ctx.orgType,
            orgId: ctx.orgId,
            reportId,
            assigneeUserId,
            assignedById: user.id,
            active: true,
            note: cleanNote,
          },
        })
      }
    })

    if (assigneeUserId && assigneeUserId !== user.id) {
      this.notifications
        ?.notifyMany?.({
          userIds: [assigneeUserId],
          type: NotificationType.REPORT_ASSIGNED,
          reportId,
          metadata: { reportTitle: report.title, orgName: ctx.orgName },
        })
        ?.catch(() => null)
    }

    await recordOrgAudit(this.prisma, {
      action: 'CREATED',
      orgType: ctx.orgType,
      orgId: ctx.orgId,
      itemType: 'ORG_REPORT_ASSIGNMENT',
      itemId: reportId,
      actorId: user.id,
      summary: assigneeUserId
        ? `Relato atribuído internamente ao membro ${assigneeUserId}`
        : 'Atribuição interna do relato removida',
    })

    const assignee = assigneeUserId
      ? await this.prisma.user.findUnique({
          where: { id: assigneeUserId },
          select: { id: true, name: true, avatarUrl: true },
        })
      : null

    return {
      reportId,
      assignee,
      note: cleanNote,
    }
  }

  /**
   * Ação rápida na caixa do mandato. Usa as MESMAS regras da página do relato (ReportLifecycleService):
   * só o destinatário muda status; quem não é destinatário precisa avocar para publicar.
   */
  async quickRespond(user: ActingUser, reportId: string, dto: QuickRespondDto) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.RESPOND_REPORTS)

    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        protocolNumber: true,
        createdAt: true,
        category: true,
        status: true,
        state: true,
        cityKey: true,
        neighborhood: true,
        city: true,
        moderationStatus: true,
        recipientType: true,
        recipientId: true,
        advocacies: {
          where: { orgType: ctx.orgType, orgId: ctx.orgId, closedAt: null },
          select: { id: true },
        },
        invitations: {
          where: { orgType: ctx.orgType, orgId: ctx.orgId },
          select: { id: true },
        },
      },
    })

    if (!report || report.moderationStatus === 'HIDDEN') throw new NotFoundException('Relato não encontrado.')
    const isRecipient = report.recipientType === ctx.orgType && report.recipientId === ctx.orgId
    const alreadyAdvocated = (report.advocacies?.length ?? 0) > 0
    const isInvited = (report.invitations?.length ?? 0) > 0

    if (!isRecipient && !isInvited && !alreadyAdvocated) {
      if (report.state !== ctx.territory.state) {
        throw new ForbiddenException('Relato fora do território deste mandato.')
      }
      if (ctx.territory.cityKey && report.cityKey !== ctx.territory.cityKey) {
        throw new ForbiddenException('Relato fora do município deste mandato.')
      }
    }

    let renderedMessage = dto.message?.trim() ?? ''
    if (dto.templateId) {
      if (!hasFeature(ctx.orgPlanType, ctx.plan, 'reply_templates')) {
        throw planRequiredException(ctx.orgPlanType, 'reply_templates')
      }
      const template = await this.prisma.replyTemplate.findFirst({
        where: { id: dto.templateId, orgType: ctx.orgType, orgId: ctx.orgId },
      })
      if (!template) {
        throw new NotFoundException('Modelo de resposta não encontrado.')
      }
      renderedMessage = this.templates.renderTemplateBody(template.body, {
        protocolo: formatReportProtocol(report.protocolNumber, report.createdAt, report.id),
        bairro: report.neighborhood ?? report.city ?? report.state ?? 'Território',
        categoria: report.category,
        prazo: 'os próximos dias',
      })
      await this.prisma.replyTemplate.update({
        where: { id: template.id },
        data: { usageCount: { increment: 1 } },
      })
    }

    if (renderedMessage) {
      renderedMessage = this.templates.sanitizePlainText(renderedMessage, 'Mensagem')
    }

    const shouldAdvocate = dto.advocate === true && !alreadyAdvocated

    if (!renderedMessage && !dto.newStatus && !shouldAdvocate) {
      throw new BadRequestException('Escreva uma mensagem, escolha um modelo, mude o status ou avoque o relato.')
    }
    if (dto.newStatus && !isRecipient) {
      throw new ForbiddenException(
        'Só quem recebeu o relato pode mudar o status. Você pode avocar e publicar atualizações.',
      )
    }
    if (dto.newStatus && !renderedMessage) {
      throw new BadRequestException('Escreva uma mensagem explicando a mudança de status.')
    }
    if (renderedMessage && !isRecipient && !alreadyAdvocated && !shouldAdvocate) {
      throw new ForbiddenException('Para publicar no relato, avoque-o antes (marque "Avocar este relato").')
    }

    let advocated = alreadyAdvocated
    if (shouldAdvocate) {
      const target = { orgType: ctx.orgType as 'POLITICIAN' | 'ENTITY', orgId: ctx.orgId }
      if (dto.promisedInDays) {
        await this.lifecycle.advocate(report.id, user, target, { promisedInDays: dto.promisedInDays })
      } else {
        await this.lifecycle.advocate(report.id, user, target)
      }
      advocated = true
    }

    let status: string = report.status
    if (dto.newStatus) {
      const res = await this.lifecycle.changeStatus(report.id, user, {
        status: dto.newStatus as unknown as UpdatableStatus,
        content: renderedMessage,
        media: dto.media,
        noEvidence: dto.noEvidence,
        archiveReason: dto.archiveReason as unknown as SharedArchiveReason | undefined,
      })
      status = res.status
    } else if (renderedMessage) {
      const res = await this.lifecycle.postUpdate(report.id, user, { content: renderedMessage, media: dto.media })
      status = res.status
    } else if (shouldAdvocate) {
      status = (await this.prisma.report.findUnique({ where: { id: report.id }, select: { status: true } }))?.status ?? status
    }

    return {
      reportId: report.id,
      status,
      advocated,
      responded: Boolean(renderedMessage),
    }
  }

  async updateGoal(user: ActingUser, dto: UpdateMandateGoalDto) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.MANAGE_PROFILE)
    if (!hasFeature(ctx.orgPlanType, ctx.plan, 'analytics_full')) {
      throw planRequiredException(ctx.orgPlanType, 'analytics_full')
    }

    const current = await this.digest.getOrInitSettings(ctx.orgType, ctx.orgId)
    const updated = await this.prisma.mandateSettings.update({
      where: { id: current.id },
      data: { monthlyGoal: dto.monthlyGoal ?? null },
    })

    await recordOrgAudit(this.prisma, {
      action: 'CREATED',
      orgType: ctx.orgType,
      orgId: ctx.orgId,
      itemType: 'MANDATE_MONTHLY_GOAL',
      itemId: updated.id,
      actorId: user.id,
      summary: updated.monthlyGoal
        ? `Meta mensal definida para ${updated.monthlyGoal} relatos`
        : 'Meta mensal removida',
    })

    return { monthlyGoal: updated.monthlyGoal }
  }

  async getOnboarding(user: ActingUser) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.VIEW_ANALYTICS)
    const settings = await this.digest.getOrInitSettings(ctx.orgType, ctx.orgId)

    const [memberCount, templateCount] = await Promise.all([
      this.prisma.orgMembership.count({
        where: { orgType: ctx.orgType, orgId: ctx.orgId, status: 'ACTIVE' },
      }),
      this.prisma.replyTemplate.count({
        where: { orgType: ctx.orgType, orgId: ctx.orgId },
      }),
    ])

    const steps = [
      {
        key: 'territoryConfirmed',
        title: 'Confirmar território do mandato',
        completed: Boolean(settings.territoryConfirmedAt || ctx.hasCityAndState),
        actionPath: '/mandato',
      },
      {
        key: 'memberInvited',
        title: 'Convidar membro do gabinete',
        completed: memberCount > 1,
        actionPath:
          ctx.orgType === OrgType.POLITICIAN
            ? `/politico/${ctx.orgId}`
            : `/entidade/${ctx.orgId}`,
      },
      {
        key: 'templateCreated',
        title: 'Criar primeiro modelo de resposta',
        completed: templateCount >= 1,
        actionPath: '/mandato/modelos',
      },
      {
        key: 'digestEnabled',
        title: 'Ativar resumo semanal por e-mail',
        completed: settings.digestEnabled,
        actionPath: '/mandato/resumo',
      },
      {
        key: 'monthlyGoalSet',
        title: 'Definir meta mensal do mandato',
        completed: settings.monthlyGoal !== null,
        actionPath: '/mandato',
      },
    ]

    const completedCount = steps.filter((s) => s.completed).length
    return {
      dismissed: settings.onboardingDismissed,
      completedCount,
      totalCount: steps.length,
      steps,
    }
  }

  async updateOnboarding(user: ActingUser, dto: UpdateOnboardingDto) {
    const ctx = await this.resolveMandateContext(user, OrgPermission.VIEW_ANALYTICS)
    const settings = await this.digest.getOrInitSettings(ctx.orgType, ctx.orgId)

    await this.prisma.mandateSettings.update({
      where: { id: settings.id },
      data: {
        ...(dto.dismissed !== undefined
          ? { onboardingDismissed: dto.dismissed }
          : {}),
        ...(dto.confirmTerritory
          ? { territoryConfirmedAt: new Date() }
          : {}),
      },
    })

    return this.getOnboarding(user)
  }
}
