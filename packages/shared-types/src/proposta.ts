import { Category } from './enums'

export enum PropostaStatus {
  DRAFT = 'DRAFT',
  PRESENTED = 'PRESENTED',
  IN_VOTE = 'IN_VOTE',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  ARCHIVED = 'ARCHIVED',
}

export enum PropostaEventType {
  CREATED = 'CREATED',
  STATUS_CHANGED = 'STATUS_CHANGED',
  UPDATED = 'UPDATED',
}

export interface PublicProposta {
  id: string
  titulo: string
  descricao: string
  status: PropostaStatus
  categorias: Category[]
  politicoId: string
  linkExterno?: string
  totalApoios: number
  totalRejeicoes: number
  createdAt: string
  updatedAt: string
  politico?: {
    id: string
    name: string
    office: string
    avatarUrl?: string | null
    party: {
      abbreviation: string
      name: string
    }
  }
}

export interface PropostaTimelineEvent {
  id: string
  tipo: PropostaEventType
  conteudo: string
  metadata?: Record<string, unknown>
  createdAt: string
  autor?: {
    id: string
    name: string
    avatarUrl?: string | null
  }
}

/** Nome de cada situação da proposta, igual no web e no celular. */
export const PROPOSTA_STATUS_LABELS: Record<PropostaStatus, string> = {
  [PropostaStatus.DRAFT]: 'Rascunho',
  [PropostaStatus.PRESENTED]: 'Apresentada',
  [PropostaStatus.IN_VOTE]: 'Em votação',
  [PropostaStatus.APPROVED]: 'Aprovada',
  [PropostaStatus.REJECTED]: 'Rejeitada',
  [PropostaStatus.ARCHIVED]: 'Arquivada',
}
