import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { CompaniesService, companyMetrics } from './companies.service'
import { CompaniesRepository } from './companies.repository'
import { UpdateCompanyDto } from './dto/update-company.dto'
import { StorageService } from '../storage/storage.service'

const STORAGE_BASE = 'https://cdn.votz.app'
const mockRepo = {
  findAll: jest.fn(),
  findById: jest.fn(),
  stats: jest.fn(),
  monthlyVolume: jest.fn(),
  findReports: jest.fn(),
  hasMemberWithPermission: jest.fn(),
  update: jest.fn(),
  countFollowers: jest.fn(),
  findFollow: jest.fn(),
  createFollow: jest.fn(),
  deleteFollow: jest.fn(),
}

const mockStorage = {
  assertOwnStorageUrl: jest.fn((url: string, folder?: string) => {
    if (!url.startsWith(`${STORAGE_BASE}/${folder ? `${folder}/` : ''}`)) {
      throw new BadRequestException('Envie o arquivo pelo Votz')
    }
  }),
}

describe('CompaniesService', () => {
  let service: CompaniesService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompaniesService,
        { provide: CompaniesRepository, useValue: mockRepo },
        { provide: StorageService, useValue: mockStorage },
      ],
    }).compile()

    service = module.get(CompaniesService)
    jest.clearAllMocks()
  })

  it('returns company with stats on findById', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'c1', tradeName: 'Acme' })
    const stats = { total: 10, resolved: 6, byStatus: { OPEN: 1, RESOLVED: 6, DISPUTED: 2 }, byCategory: [] }
    mockRepo.stats.mockResolvedValue(stats)
    mockRepo.monthlyVolume.mockResolvedValue([{ month: '2026-11', count: 3 }])
    mockRepo.countFollowers.mockResolvedValue(12)
    const res = await service.findById('c1')
    expect(res).toEqual({
      id: 'c1', tradeName: 'Acme', stats, followersCount: 12,
      monthlyVolume: [{ month: '2026-11', count: 3 }],
      metrics: { responseRate: 90, resolutionRate: 60, contestationRate: 25, trustBadge: true, classification: 'Empresa Comprometida' },
    })
  })

  it('companyMetrics: zero sem relatos e classificação em alerta', () => {
    expect(companyMetrics({ total: 0, resolved: 0, byStatus: {} })).toEqual({
      responseRate: 0, resolutionRate: 0, contestationRate: 0, trustBadge: false, classification: 'Empresa em Alerta',
    })
  })

  it('findReports passes the period filter as a date', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'c1' })
    mockRepo.findReports.mockResolvedValue({ data: [], meta: {} })
    await service.findReports('c1', 1, 10, 'OPEN', '2026-10-29T00:00:00.000Z')
    expect(mockRepo.findReports).toHaveBeenCalledWith('c1', 1, 10, 'OPEN', new Date('2026-10-29T00:00:00.000Z'))
  })

  it('findReports rejects an invalid period date', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'c1' })
    await expect(service.findReports('c1', 1, 10, undefined, 'ontem')).rejects.toThrow(BadRequestException)
  })

  it('throws NotFoundException when company missing', async () => {
    mockRepo.findById.mockResolvedValue(null)
    mockRepo.stats.mockResolvedValue({})
    await expect(service.findById('missing')).rejects.toThrow(NotFoundException)
  })

  it('checks MANAGE_PROFILE permission before update', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'c1' })
    mockRepo.hasMemberWithPermission.mockResolvedValue(false)
    await expect(service.update('c1', 'u1', { website: 'https://x.com' } as any)).rejects.toThrow(
      ForbiddenException,
    )

    mockRepo.hasMemberWithPermission.mockResolvedValue(true)
    mockRepo.update.mockResolvedValue({ id: 'c1', website: 'https://x.com' })
    const res = await service.update('c1', 'u1', { website: 'https://x.com' } as any)
    expect(res.website).toBe('https://x.com')
  })

  it('validates logoUrl belongs to entities folder and blocks ftp:// on website', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'c1' })
    mockRepo.hasMemberWithPermission.mockResolvedValue(true)

    await expect(
      service.update('c1', 'u1', { logoUrl: 'https://evil.example/logo.png' }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      service.update('c1', 'u1', { logoUrl: `${STORAGE_BASE}/avatars/wrong.png` }),
    ).rejects.toThrow(BadRequestException)

    mockRepo.update.mockResolvedValue({ id: 'c1', logoUrl: `${STORAGE_BASE}/entities/logo.png` })
    await expect(
      service.update('c1', 'u1', { logoUrl: `${STORAGE_BASE}/entities/logo.png` }),
    ).resolves.toMatchObject({ logoUrl: `${STORAGE_BASE}/entities/logo.png` })

    const ftpDto = plainToInstance(UpdateCompanyDto, { website: 'ftp://files.example.com' })
    expect(await validate(ftpDto)).not.toHaveLength(0)
  })

  it('só aceita capa enviada pelo Votz (pasta covers)', async () => {
    mockRepo.findById.mockResolvedValue({ id: 'c1' })
    mockRepo.hasMemberWithPermission.mockResolvedValue(true)
    await expect(
      service.update('c1', 'u1', { coverUrl: 'https://evil.example/capa.png' }),
    ).rejects.toThrow(BadRequestException)
    await expect(
      service.update('c1', 'u1', { coverUrl: `${STORAGE_BASE}/entities/capa.png` }),
    ).rejects.toThrow(BadRequestException)

    mockRepo.update.mockResolvedValue({ id: 'c1', coverUrl: `${STORAGE_BASE}/covers/capa.png` })
    await expect(
      service.update('c1', 'u1', { coverUrl: `${STORAGE_BASE}/covers/capa.png` }),
    ).resolves.toMatchObject({ coverUrl: `${STORAGE_BASE}/covers/capa.png` })
  })

  describe('seguir empresa', () => {
    it('começa a seguir quando ainda não seguia', async () => {
      mockRepo.findById.mockResolvedValue({ id: 'c1' })
      mockRepo.findFollow.mockResolvedValue(null)
      await expect(service.followToggle('c1', 'u1')).resolves.toEqual({ following: true })
      expect(mockRepo.createFollow).toHaveBeenCalledWith('u1', 'c1')
      expect(mockRepo.deleteFollow).not.toHaveBeenCalled()
    })

    it('deixa de seguir quando já seguia', async () => {
      mockRepo.findById.mockResolvedValue({ id: 'c1' })
      mockRepo.findFollow.mockResolvedValue({ id: 'f1' })
      await expect(service.followToggle('c1', 'u1')).resolves.toEqual({ following: false })
      expect(mockRepo.deleteFollow).toHaveBeenCalledWith('f1')
      expect(mockRepo.createFollow).not.toHaveBeenCalled()
    })

    it('recusa seguir empresa que não existe', async () => {
      mockRepo.findById.mockResolvedValue(null)
      await expect(service.followToggle('nope', 'u1')).rejects.toThrow(NotFoundException)
      expect(mockRepo.createFollow).not.toHaveBeenCalled()
    })

    it('informa se o usuário segue a empresa', async () => {
      mockRepo.findFollow.mockResolvedValueOnce({ id: 'f1' })
      await expect(service.isFollowing('c1', 'u1')).resolves.toEqual({ following: true })
      mockRepo.findFollow.mockResolvedValueOnce(null)
      await expect(service.isFollowing('c1', 'u1')).resolves.toEqual({ following: false })
    })
  })
})
