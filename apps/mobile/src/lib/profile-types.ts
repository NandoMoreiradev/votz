import type { PoliticianMandateStatus } from '@votz/shared-types'
import type { PublicProfile } from './types'

/** Dados de prestação de contas dos perfis, como a API devolve (mesmos campos que o web usa). */
export interface CategoryStat { category: string; count: number }
export interface MonthlyVolumeDatum { month: string; count: number }

export interface ProfileMetrics {
  responseRate: number
  resolutionRate: number
  contestationRate: number
  disputesUpheldRate?: number
  confirmedRate?: number
  commitmentRate?: number
  trustBadge: boolean
  classification: string
}

export interface Mandatometer {
  total: number
  resolved: number
  inProgress: number
  open: number
  disputed: number
  confirmed?: number
  disputesUpheld?: number
  byCategory: CategoryStat[]
  commitments?: { total: number; fulfilled: number; inProgress: number; overdue: number; withdrawn: number; abandoned: number }
}

export interface PoliticianDetail extends PublicProfile {
  name: string
  office: string
  status: PoliticianMandateStatus
  termStart: string
  termEnd: string
  electoralZone: string
  website: string | null
  party: { id: string; name: string; abbreviation: string; number: number; logoUrl: string | null }
  mandatometer: Mandatometer | null
  monthlyVolume?: MonthlyVolumeDatum[]
  metrics?: ProfileMetrics
}

export interface AnalyticsRatio { value: number | null }
export interface PublicAnalytics {
  sampleSize: number | null
  minCellSize: number
  suppressed: boolean
  hasOwnSla?: boolean
  definitionVersion: string
  kpis: {
    volume: number | null
    resolutionRate: AnalyticsRatio
    firstResponseMedianH: number | null
    responseRate: AnalyticsRatio
    slaComplianceRate?: AnalyticsRatio
  }
}

export interface OrgReportStats {
  total: number
  resolved: number
  byStatus: Record<string, number>
  byCategory: CategoryStat[]
}

/** Entidade pública como a API devolve no detalhe (mesmos campos que o web usa). */
export interface EntityDetail extends PublicProfile {
  legalName: string
  type: string
  cnpj: string | null
  website: string | null
  votzScore: number
  slaHours: Record<string, number> | null
  stats?: OrgReportStats
  monthlyVolume?: MonthlyVolumeDatum[]
  metrics?: ProfileMetrics
}

export interface CompanyBranch { id: string; name: string; city: string; state: string }

/** Empresa como a API devolve no detalhe (mesmos campos que o web usa). */
export interface CompanyDetail extends PublicProfile {
  legalName: string
  tradeName: string
  cnpj: string
  sector: string
  size: string
  plan: string
  website: string | null
  votzScore: number
  slaHours: number
  branches: CompanyBranch[]
  stats?: OrgReportStats
  monthlyVolume?: MonthlyVolumeDatum[]
  metrics?: ProfileMetrics
}
