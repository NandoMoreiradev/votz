import { Injectable } from '@nestjs/common'
import { Prisma, CompanySector } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { ReportStatus } from '@votz/shared-types'

const COMPANY_PUBLIC_SELECT = {
  id: true,
  legalName: true,
  tradeName: true,
  username: true,
  cnpj: true,
  sector: true,
  size: true,
  verified: true,
  plan: true,
  votzScore: true,
  slaHours: true,
  logoUrl: true,
  coverUrl: true,
  website: true,
  createdAt: true,
  branches: {
    select: { id: true, name: true, address: true, city: true, state: true },
    orderBy: { name: 'asc' as const },
    take: 50,
  },
} as const

const REPORT_SELECT = {
  id: true,
  title: true,
  category: true,
  status: true,
  pressureScore: true,
  city: true,
  state: true,
  createdAt: true,
  _count: { select: { votes: true, comments: true } },
} as const

@Injectable()
export class CompaniesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.company.findUnique({ where: { id }, select: COMPANY_PUBLIC_SELECT })
  }

  findByCnpj(cnpj: string) {
    return this.prisma.company.findUnique({ where: { cnpj }, select: { id: true } })
  }

  async findAll(params: {
    sector?: CompanySector
    city?: string
    state?: string
    search?: string
    page: number
    limit: number
  }) {
    const where: Prisma.CompanyWhereInput = {
      ...(params.sector && { sector: params.sector }),
      ...(params.search && {
        OR: [
          { legalName: { contains: params.search, mode: 'insensitive' } },
          { tradeName: { contains: params.search, mode: 'insensitive' } },
        ],
      }),
      ...(params.city && {
        branches: { some: { city: { contains: params.city, mode: 'insensitive' } } },
      }),
      ...(params.state && {
        branches: { some: { state: params.state } },
      }),
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({
        where,
        select: COMPANY_PUBLIC_SELECT,
        orderBy: { votzScore: 'desc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      this.prisma.company.count({ where }),
    ])

    return {
      data,
      meta: { page: params.page, limit: params.limit, total, totalPages: Math.ceil(total / params.limit) },
    }
  }

  countFollowers(companyId: string) {
    return this.prisma.userCompanyFollower.count({ where: { companyId } })
  }

  findFollow(userId: string, companyId: string) {
    return this.prisma.userCompanyFollower.findUnique({
      where: { userId_companyId: { userId, companyId } },
      select: { id: true },
    })
  }

  createFollow(userId: string, companyId: string) {
    return this.prisma.userCompanyFollower.create({ data: { userId, companyId }, select: { id: true } })
  }

  deleteFollow(id: string) {
    return this.prisma.userCompanyFollower.delete({ where: { id }, select: { id: true } })
  }

  update(id: string, data: Prisma.CompanyUpdateInput) {
    return this.prisma.company.update({ where: { id }, data, select: COMPANY_PUBLIC_SELECT })
  }

  createBranch(companyId: string, data: { name: string; address: string; city: string; state: string; latitude?: number; longitude?: number }) {
    return this.prisma.branch.create({
      data: {
        companyId,
        name: data.name,
        address: data.address,
        city: data.city,
        state: data.state.toUpperCase(),
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
      },
    })
  }

  findBranch(companyId: string, branchId: string) {
    return this.prisma.branch.findFirst({ where: { id: branchId, companyId } })
  }

  updateBranch(branchId: string, data: { name?: string; address?: string; city?: string; state?: string }) {
    return this.prisma.branch.update({
      where: { id: branchId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.state !== undefined ? { state: data.state.toUpperCase() } : {}),
      },
    })
  }

  deleteBranch(branchId: string) {
    return this.prisma.branch.delete({ where: { id: branchId } })
  }

  async findReports(companyId: string, page: number, limit: number, status?: string, from?: Date) {
    const where: Prisma.ReportWhereInput = {
      recipientType: 'COMPANY',
      recipientId: companyId,
      ...(status && { status: status as any }),
      ...(from && { createdAt: { gte: from } }),
    }
    const [data, total] = await this.prisma.$transaction([
      this.prisma.report.findMany({
        where,
        select: REPORT_SELECT,
        orderBy: { pressureScore: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.report.count({ where }),
    ])
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  }

  /** Relatos por mês nos últimos 12 meses (mesma conta da entidade). */
  async monthlyVolume(companyId: string): Promise<{ month: string; count: number }[]> {
    const since = new Date()
    since.setMonth(since.getMonth() - 11)
    since.setDate(1)
    since.setHours(0, 0, 0, 0)

    const reports = await this.prisma.report.findMany({
      where: { recipientType: 'COMPANY', recipientId: companyId, createdAt: { gte: since } },
      select: { createdAt: true },
    })

    const months: Record<string, number> = {}
    for (let i = 11; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      months[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] = 0
    }
    for (const r of reports) {
      const d = new Date(r.createdAt)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (key in months) months[key]++
    }
    return Object.entries(months).map(([month, count]) => ({ month, count }))
  }

  async stats(companyId: string) {
    const where = { recipientType: 'COMPANY' as const, recipientId: companyId }
    const [byStatusRaw, byCategoryRaw] = await Promise.all([
      this.prisma.report.groupBy({ by: ['status'], where, _count: true }),
      this.prisma.report.groupBy({ by: ['category'], where, _count: true }),
    ])
    const byStatus = byStatusRaw.reduce(
      (acc, r) => ({ ...acc, [r.status]: r._count }),
      {} as Record<ReportStatus, number>,
    )
    const byCategory = byCategoryRaw
      .sort((a, b) => b._count - a._count)
      .map((r) => ({ category: r.category, count: r._count }))
    const total = byStatusRaw.reduce((s, r) => s + r._count, 0)
    const resolved = byStatus[ReportStatus.RESOLVED] ?? 0
    return { total, resolved, byStatus, byCategory }
  }

  hasMemberWithPermission(userId: string, companyId: string, permission: string) {
    return this.prisma.orgMembership.findFirst({
      where: {
        userId,
        orgType: 'COMPANY',
        orgId: companyId,
        status: 'ACTIVE',
        role: { permissions: { has: permission as any } },
      },
      select: { id: true },
    })
  }
}
