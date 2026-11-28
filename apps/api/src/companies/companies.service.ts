import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common'
import { ReportStatus } from '@votz/shared-types'
import { CompaniesRepository } from './companies.repository'
import { StorageService } from '../storage/storage.service'
import { ListCompaniesDto } from './dto/list-companies.dto'
import { UpdateCompanyDto } from './dto/update-company.dto'
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto'

@Injectable()
export class CompaniesService {
  constructor(
    private readonly repo: CompaniesRepository,
    private readonly storage: StorageService,
  ) {}

  async findAll(query: ListCompaniesDto) {
    return this.repo.findAll({
      sector: query.sector,
      city: query.city,
      state: query.state,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    })
  }

  async findById(id: string) {
    const [company, stats, monthlyVolume, followersCount] = await Promise.all([
      this.repo.findById(id),
      this.repo.stats(id),
      this.repo.monthlyVolume(id),
      this.repo.countFollowers(id),
    ])
    if (!company) throw new NotFoundException('Company not found')
    return { ...company, stats, monthlyVolume, metrics: companyMetrics(stats), followersCount }
  }

  async findReports(companyId: string, page: number, limit: number, status?: string, from?: string) {
    const company = await this.repo.findById(companyId)
    if (!company) throw new NotFoundException('Company not found')
    const fromDate = from ? new Date(from) : undefined
    if (fromDate && Number.isNaN(fromDate.getTime())) throw new BadRequestException('Data inválida em "from"')
    return this.repo.findReports(companyId, page, limit, status, fromDate)
  }

  async update(id: string, userId: string, dto: UpdateCompanyDto) {
    const company = await this.repo.findById(id)
    if (!company) throw new NotFoundException('Company not found')

    const hasPerm = await this.repo.hasMemberWithPermission(userId, id, 'MANAGE_PROFILE')
    if (!hasPerm) throw new ForbiddenException('Permissão insuficiente')

    if (dto.logoUrl !== undefined) {
      this.storage.assertOwnStorageUrl(dto.logoUrl, 'entities')
    }

    if (dto.coverUrl !== undefined) {
      this.storage.assertOwnStorageUrl(dto.coverUrl, 'covers')
    }

    return this.repo.update(id, dto)
  }

  private async assertCanManageProfile(companyId: string, userId: string) {
    const company = await this.repo.findById(companyId)
    if (!company) throw new NotFoundException('Company not found')
    const hasPerm = await this.repo.hasMemberWithPermission(userId, companyId, 'MANAGE_PROFILE')
    if (!hasPerm) throw new ForbiddenException('Permissão insuficiente')
  }

  async createBranch(companyId: string, userId: string, dto: CreateBranchDto) {
    await this.assertCanManageProfile(companyId, userId)
    return this.repo.createBranch(companyId, dto)
  }

  async updateBranch(companyId: string, branchId: string, userId: string, dto: UpdateBranchDto) {
    await this.assertCanManageProfile(companyId, userId)
    const branch = await this.repo.findBranch(companyId, branchId)
    if (!branch) throw new NotFoundException('Filial não encontrada')
    return this.repo.updateBranch(branchId, dto)
  }

  async deleteBranch(companyId: string, branchId: string, userId: string) {
    await this.assertCanManageProfile(companyId, userId)
    const branch = await this.repo.findBranch(companyId, branchId)
    if (!branch) throw new NotFoundException('Filial não encontrada')
    await this.repo.deleteBranch(branchId)
    return { deleted: true }
  }

  async followToggle(companyId: string, userId: string) {
    const company = await this.repo.findById(companyId)
    if (!company) throw new NotFoundException('Company not found')
    const existing = await this.repo.findFollow(userId, companyId)
    if (existing) {
      await this.repo.deleteFollow(existing.id)
      return { following: false }
    }
    await this.repo.createFollow(userId, companyId)
    return { following: true }
  }

  async isFollowing(companyId: string, userId: string) {
    const existing = await this.repo.findFollow(userId, companyId)
    return { following: !!existing }
  }
}

/**
 * Taxas da empresa com as mesmas fórmulas da entidade (entities.service.ts): respondidos,
 * resolvidos, contestados, selo de confiança e classificação.
 */
export function companyMetrics(stats: { total: number; resolved: number; byStatus: Record<string, number> } | null | undefined) {
  const total = stats?.total ?? 0
  const resolved = stats?.resolved ?? 0
  const open = stats?.byStatus?.[ReportStatus.OPEN] ?? 0
  const disputed = stats?.byStatus?.[ReportStatus.DISPUTED] ?? 0
  const responseRate = total > 0 ? Math.round(((total - open) / total) * 100) : 0
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0
  const contestationRate = resolved + disputed > 0 ? Math.round((disputed / (resolved + disputed)) * 100) : 0
  const trustBadge = responseRate >= 70 && resolutionRate >= 50
  const classification =
    responseRate >= 80 && resolutionRate >= 60 ? 'Empresa Comprometida' :
    responseRate >= 60 ? 'Empresa Regular' :
    responseRate >= 30 ? 'Empresa Omissa' : 'Empresa em Alerta'
  return { responseRate, resolutionRate, contestationRate, trustBadge, classification }
}
