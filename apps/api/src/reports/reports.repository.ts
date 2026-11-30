import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { syncReportSlaState } from '../report-lifecycle/sla-sync'
import { CreateReportDto } from './dto/create-report.dto'
import {
  Category,
  ReportStatus,
  RecipientType,
  VoteType,
  computeSla,
  encodeGeohash7,
  normalizeLocationKey,
  parseProtocolNumberQuery,
} from '@votz/shared-types'
import { FollowerActorType, SlaState } from '@prisma/client'

export interface SimilarReportFilters {
  state?: string
  cityKey?: string
  cityLower?: string
  category?: string
}

export interface SimilarReportRow {
  id: string
  title: string
  description: string
  category: string
  status: string
  city: string | null
  state: string | null
  createdAt: Date
  pressureScore: number
  score: number
}

const ACTOR_SELECT = {
  id: true,
  name: true,
  avatarUrl: true,
} as const

// Primeira avocação ativa (selo "avocado por" no feed).
const ADVOCACY_SELECT = {
  where: { closedAt: null },
  select: { orgType: true, orgId: true, createdAt: true },
  take: 1,
  orderBy: { createdAt: 'asc' as const },
} as const

const PUBLIC_REPORT_SELECT = {
  id: true,
  protocolNumber: true,
  title: true,
  description: true,
  category: true,
  status: true,
  anonymous: true,
  latitude: true,
  longitude: true,
  normalizedAddress: true,
  city: true,
  state: true,
  neighborhood: true,
  media: true,
  pressureScore: true,
  recipientType: true,
  recipientId: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { votes: { where: { type: VoteType.SUPPORT } }, comments: true } },
  author: { select: { id: true, name: true, avatarUrl: true } },
} as const

type WithMeToo<T extends { id: string; _count: { votes: number; comments: number } }> =
  T & { _count: T['_count'] & { meTooVotes: number } }

@Injectable()
export class ReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  private async mergeMeToo<T extends { id: string; _count: { votes: number; comments: number } }>(
    items: T[],
  ): Promise<WithMeToo<T>[]> {
    if (items.length === 0) return []
    const groups = await this.prisma.vote.groupBy({
      by: ['reportId'],
      where: { reportId: { in: items.map(r => r.id) }, type: VoteType.ME_TOO },
      _count: { _all: true },
    })
    const map = new Map(groups.map(g => [g.reportId, g._count._all]))
    return items.map(r => ({ ...r, _count: { ...r._count, meTooVotes: map.get(r.id) ?? 0 } }))
  }

  async create(dto: CreateReportDto, authorId: string | null) {
    const city = dto.city ?? null
    const neighborhood = dto.neighborhood ?? null
    const now = new Date()

    let slaFields: {
      slaStartedAt?: Date
      slaDueAt?: Date
      slaState?: SlaState
      resolutionSlaDueAt?: Date | null
      resolutionSlaState?: SlaState | null
    } = {}

    if (dto.recipientType === RecipientType.ENTITY && dto.recipientId) {
      const entity = await this.prisma.entity.findUnique({
        where: { id: dto.recipientId },
        select: { slaHours: true, resolutionSlaHours: true, slaEscalationHours: true },
      })
      const sla = computeSla(
        {
          category: dto.category,
          status: ReportStatus.OPEN,
          createdAt: now,
          slaStartedAt: now,
        },
        {
          slaHours: (entity?.slaHours as Record<string, number> | null) ?? null,
          resolutionSlaHours: (entity?.resolutionSlaHours as Record<string, number> | null) ?? null,
          escalationHours: entity?.slaEscalationHours ?? 24,
        },
        now,
      )
      slaFields = {
        slaStartedAt: sla.slaStartedAt,
        slaDueAt: sla.slaDueAt,
        slaState: (sla.slaState as SlaState | null) ?? SlaState.ON_TIME,
        resolutionSlaDueAt: sla.resolution?.dueAt ?? null,
        resolutionSlaState: (sla.resolution?.state as SlaState | null) ?? null,
      }
    }

    return this.prisma.report.create({
      data: {
        title: dto.title.trim(),
        description: dto.description.trim(),
        category: dto.category,
        anonymous: dto.anonymous ?? false,
        // Pedido de contato da imprensa só faz sentido em relato público: anônimo nem guarda quem escreveu.
        pressContactOk: dto.anonymous ? false : (dto.pressContactOk ?? false),
        latitude: dto.latitude,
        longitude: dto.longitude,
        cell7: encodeGeohash7(dto.latitude, dto.longitude),
        normalizedAddress: dto.typedAddress ?? null,
        city,
        cityKey: city ? normalizeLocationKey(city) || null : null,
        state: dto.state ?? null,
        neighborhood,
        neighborhoodKey: neighborhood ? normalizeLocationKey(neighborhood) || null : null,
        recipientType: dto.recipientType,
        recipientId: dto.recipientId,
        authorId: dto.anonymous ? null : authorId,
        media: dto.media ?? [],
        ...slaFields,
      },
      select: PUBLIC_REPORT_SELECT,
    })
  }

  async findById(id: string) {
    const report = await this.prisma.report.findUnique({
      where: { id },
      select: {
        ...PUBLIC_REPORT_SELECT,
        moderationStatus: true,
        firstResponseAt: true,
        resolvedAt: true,
        archivedAt: true,
        archiveReason: true,
        resolutionConfirmedAt: true,
        resolvedWithoutEvidence: true,
        advocacies: {
          orderBy: { createdAt: 'asc' },
          select: {
            orgType: true,
            orgId: true,
            message: true,
            promisedFor: true,
            createdAt: true,
            closedAt: true,
            closedReason: true,
          },
        },
        invitations: {
          orderBy: { createdAt: 'asc' },
          select: {
            orgType: true,
            orgId: true,
            createdAt: true,
          },
        },
        timeline: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            type: true,
            content: true,
            metadata: true,
            createdAt: true,
            author: { select: ACTOR_SELECT },
          },
        },
      },
    })
    if (!report) return null
    const [enriched] = await this.mergeMeToo([report])
    return enriched
  }

  async findAll(filters: {
    category?: Category
    status?: ReportStatus
    city?: string
    state?: string
    search?: string
    page: number
    limit: number
  }) {
    const search = filters.search?.trim()
    const protocolQuery = parseProtocolNumberQuery(search)
    const where: Prisma.ReportWhereInput = {
      moderationStatus: { not: 'HIDDEN' as const },
      ...(filters.category && { category: filters.category }),
      ...(filters.status && { status: filters.status }),
      ...(filters.city && { city: { contains: filters.city, mode: 'insensitive' as const } }),
      ...(filters.state && { state: filters.state }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
          ...(protocolQuery ? [{ protocolNumber: protocolQuery }] : []),
        ],
      }),
    }

    const [raw, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        select: {
          ...PUBLIC_REPORT_SELECT,
          advocacies: ADVOCACY_SELECT,
        },
        orderBy: [{ pressureScore: 'desc' }, { createdAt: 'desc' }],
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      this.prisma.report.count({ where }),
    ])

    const reports = await this.mergeMeToo(raw)
    return { reports, total }
  }

  syncSlaState(id: string, now = new Date()) {
    return syncReportSlaState(this.prisma, id, now)
  }

  async findAuthorId(id: string): Promise<string | null> {
    const report = await this.prisma.report.findUnique({
      where: { id },
      select: { authorId: true },
    })
    return report?.authorId ?? null
  }

  async updateRecipient(reportId: string, recipientType: string, recipientId: string) {
    const now = new Date()
    let extraSla: Record<string, unknown> = {
      slaStartedAt: null,
      slaDueAt: null,
      slaState: null,
      slaMetAt: null,
      resolutionSlaDueAt: null,
      resolutionSlaState: null,
      resolutionSlaMetAt: null,
    }

    if (recipientType === RecipientType.ENTITY) {
      const existing = await this.prisma.report.findUnique({
        where: { id: reportId },
        select: { category: true, status: true, firstResponseAt: true, resolvedAt: true },
      })
      const entity = await this.prisma.entity.findUnique({
        where: { id: recipientId },
        select: { slaHours: true, resolutionSlaHours: true, slaEscalationHours: true },
      })
      if (existing) {
        const computed = computeSla(
          {
            category: existing.category as Category,
            status: existing.status as ReportStatus,
            createdAt: now,
            firstResponseAt: null,
            resolvedAt: existing.resolvedAt,
            slaStartedAt: now,
          },
          {
            slaHours: (entity?.slaHours as Record<string, number> | null) ?? null,
            resolutionSlaHours: (entity?.resolutionSlaHours as Record<string, number> | null) ?? null,
            escalationHours: entity?.slaEscalationHours ?? 24,
          },
          now,
        )
        extraSla = {
          slaStartedAt: computed.slaStartedAt,
          slaDueAt: computed.slaDueAt,
          slaState: (computed.slaState as SlaState | null) ?? null,
          slaMetAt: computed.slaMetAt,
          resolutionSlaDueAt: computed.resolution?.dueAt ?? null,
          resolutionSlaState: (computed.resolution?.state as SlaState | null) ?? null,
          resolutionSlaMetAt: computed.resolution?.metAt ?? null,
        }
      }
    }

    return this.prisma.report.update({
      where: { id: reportId },
      // Novo destinatário começa do zero: a resposta do anterior não conta como resposta dele.
      data: { recipientType: recipientType as any, recipientId, firstResponseAt: null, ...extraSla },
      select: { id: true, recipientType: true, recipientId: true },
    })
  }

  findAuthorIdByReport(reportId: string) {
    return this.prisma.report.findUnique({
      where: { id: reportId },
      select: { authorId: true, status: true, recipientType: true, recipientId: true },
    })
  }

  // ── Followers ────────────────────────────────────────────────────────────────

  async addFollower(reportId: string, actorType: FollowerActorType, actorId: string) {
    return this.prisma.reportFollower.upsert({
      where: { reportId_actorType_actorId: { reportId, actorType, actorId } },
      create: { reportId, actorType, actorId },
      update: {},
    })
  }

  async removeFollower(reportId: string, actorType: FollowerActorType, actorId: string) {
    await this.prisma.reportFollower.deleteMany({
      where: { reportId, actorType, actorId },
    })
  }

  async findFollower(reportId: string, actorType: FollowerActorType, actorId: string) {
    return this.prisma.reportFollower.findUnique({
      where: { reportId_actorType_actorId: { reportId, actorType, actorId } },
    })
  }

  async getFollowers(reportId: string) {
    const followers = await this.prisma.reportFollower.findMany({
      where: { reportId },
      orderBy: { createdAt: 'asc' },
    })

    const politicianIds = followers
      .filter(f => f.actorType === FollowerActorType.POLITICIAN)
      .map(f => f.actorId)
    const entityIds = followers
      .filter(f => f.actorType === FollowerActorType.ENTITY)
      .map(f => f.actorId)

    const [politicians, entities] = await Promise.all([
      politicianIds.length
        ? this.prisma.politician.findMany({
            where: { id: { in: politicianIds } },
            select: { id: true, name: true, office: true, state: true },
          })
        : [],
      entityIds.length
        ? this.prisma.entity.findMany({
            where: { id: { in: entityIds } },
            select: { id: true, legalName: true, type: true },
          })
        : [],
    ])

    return {
      count: followers.length,
      politicians,
      entities,
    }
  }

  // ── Similarity search ────────────────────────────────────────────────────────

  private buildSimilarityConditions(filters?: SimilarReportFilters): Prisma.Sql[] {
    const conditions: Prisma.Sql[] = [
      Prisma.sql`status <> 'ARCHIVED'`,
      Prisma.sql`moderation_status <> 'HIDDEN'`,
    ]
    if (filters?.state) conditions.push(Prisma.sql`state = ${filters.state}`)
    if (filters?.cityKey) {
      conditions.push(Prisma.sql`(city_key = ${filters.cityKey} OR lower(city) = ${filters.cityLower ?? filters.cityKey})`)
    }
    if (filters?.category) conditions.push(Prisma.sql`category = ${filters.category}::"Category"`)
    return conditions
  }

  async findByTrigram(
    title: string,
    description: string,
    limit: number,
    filters?: SimilarReportFilters,
  ): Promise<SimilarReportRow[]> {
    const trimmedDesc = description.trim()
    const conditions = this.buildSimilarityConditions(filters)
    const matchExpr = trimmedDesc
      ? Prisma.sql`(similarity(title, ${title}) > 0.2 OR similarity(description, ${trimmedDesc}) > 0.15)`
      : Prisma.sql`similarity(title, ${title}) > 0.2`
    const scoreExpr = trimmedDesc
      ? Prisma.sql`GREATEST(similarity(title, ${title}), similarity(description, ${trimmedDesc}))`
      : Prisma.sql`similarity(title, ${title})`
    conditions.push(matchExpr)

    return this.prisma.$queryRaw<SimilarReportRow[]>(Prisma.sql`
      SELECT
        id, title, description, category::text, status::text, city, state,
        "createdAt", "pressureScore",
        ${scoreExpr} AS score
      FROM reports
      WHERE ${Prisma.join(conditions, ' AND ')}
      ORDER BY score DESC
      LIMIT ${limit}
    `)
  }

  async findByFullText(
    query: string,
    limit: number,
    filters?: SimilarReportFilters,
  ): Promise<SimilarReportRow[]> {
    // Converte AND (plainto_tsquery default) para OR para aceitar matches parciais;
    // NULLIF evita erro/match vazio quando a consulta só tem stopwords.
    const conditions = [
      ...this.buildSimilarityConditions(filters),
      Prisma.sql`q.tsq IS NOT NULL`,
      Prisma.sql`search_vector @@ to_tsquery('portuguese', q.tsq)`,
    ]

    return this.prisma.$queryRaw<SimilarReportRow[]>(Prisma.sql`
      WITH q AS (
        SELECT NULLIF(regexp_replace(plainto_tsquery('portuguese', ${query})::text, ' & ', ' | ', 'g'), '') AS tsq
      )
      SELECT
        id, title, description, category::text, status::text, city, state,
        "createdAt", "pressureScore",
        ts_rank(search_vector, to_tsquery('portuguese', q.tsq)) AS score
      FROM reports, q
      WHERE ${Prisma.join(conditions, ' AND ')}
      ORDER BY score DESC
      LIMIT ${limit}
    `)
  }

  /**
   * `minScore` é a similaridade mínima (0 a 1). Com o modelo atual (`gemini-embedding-001`, 768 dimensões),
   * texto sem relação fica perto de 0,60 e o parecido de verdade passa de 0,75; o antigo corte de 0,60 deixaria tudo passar.
   */
  async findByEmbedding(
    embedding: number[],
    limit: number,
    minScore = 0.72,
    filters?: SimilarReportFilters,
  ): Promise<SimilarReportRow[]> {
    if (embedding.length === 0 || !embedding.every(Number.isFinite)) return []
    const vectorLiteral = `[${embedding.map(n => n.toFixed(8)).join(',')}]`
    const conditions = [
      ...this.buildSimilarityConditions(filters),
      Prisma.sql`embedding IS NOT NULL`,
      Prisma.sql`1 - (embedding <=> ${vectorLiteral}::vector) > ${minScore}`,
    ]

    return this.prisma.$queryRaw<SimilarReportRow[]>(Prisma.sql`
      SELECT
        id, title, description, category::text, status::text, city, state,
        "createdAt", "pressureScore",
        1 - (embedding <=> ${vectorLiteral}::vector) AS score
      FROM reports
      WHERE ${Prisma.join(conditions, ' AND ')}
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT ${limit}
    `)
  }

  /** Relatos ainda sem embedding (o job só roda para relato novo; o modelo antigo falhava), os mais novos primeiro. */
  async findWithoutEmbedding(limit: number): Promise<Array<{ id: string; title: string; description: string }>> {
    return this.prisma.$queryRaw<Array<{ id: string; title: string; description: string }>>(
      Prisma.sql`
        SELECT id, title, description
        FROM reports
        WHERE embedding IS NULL AND status <> 'ARCHIVED'
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
      `
    )
  }

  async updateEmbedding(reportId: string, embedding: number[]): Promise<void> {
    const vectorLiteral = `[${embedding.map(n => n.toFixed(8)).join(',')}]`
    await this.prisma.$executeRaw(
      Prisma.sql`
        UPDATE reports
        SET embedding = ${Prisma.raw(`'${vectorLiteral}'::vector`)}
        WHERE id = ${reportId}
      `
    )
  }

  async getFollowerUserIds(reportId: string): Promise<string[]> {
    const followers = await this.prisma.reportFollower.findMany({
      where: { reportId },
    })

    const politicianIds = followers.filter(f => f.actorType === FollowerActorType.POLITICIAN).map(f => f.actorId)
    const entityIds     = followers.filter(f => f.actorType === FollowerActorType.ENTITY).map(f => f.actorId)

    const [politicianMembers, entityMembers] = await Promise.all([
      politicianIds.length
        ? this.prisma.orgMembership.findMany({ where: { orgType: 'POLITICIAN', orgId: { in: politicianIds }, status: 'ACTIVE' }, select: { userId: true } })
        : [],
      entityIds.length
        ? this.prisma.orgMembership.findMany({ where: { orgType: 'ENTITY', orgId: { in: entityIds }, status: 'ACTIVE' }, select: { userId: true } })
        : [],
    ])

    return [...politicianMembers.map(m => m.userId), ...entityMembers.map(m => m.userId)]
  }
}
