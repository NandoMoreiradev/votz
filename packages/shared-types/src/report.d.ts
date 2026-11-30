import { Category, RecipientType, ReportStatus } from './enums';
import type { MediaItemDto } from './media';
export declare const REPORT_MAX_INVITATIONS = 20;
/**
 * Formata o número sequencial de protocolo de um relato no padrão `VTZ-AAAA-NNNNNN`
 * (ex.: `VTZ-2026-000042`). Acima de 999.999 cresce naturalmente sem truncar.
 */
export declare function formatReportProtocol(protocolNumber: number | null | undefined, createdAt?: Date | string | null, fallbackId?: string): string;
/**
 * Extrai o número inteiro de protocolo de uma string de busca.
 * Aceita: `VTZ-2026-000042`, `#VTZ-2026-000042`, `#42`, `000042`, `42`.
 * Retorna `null` se não for uma busca de protocolo válida.
 */
export declare function parseProtocolNumberQuery(raw: string | null | undefined): number | null;
export interface PublicReport {
    id: string;
    protocolNumber?: number;
    protocol?: string;
    title: string;
    description: string;
    category: Category;
    status: ReportStatus;
    anonymous: boolean;
    latitude?: number;
    longitude?: number;
    normalizedAddress?: string;
    city?: string;
    state?: string;
    neighborhood?: string;
    media: string[];
    /** Só no detalhe: tamanho e moldura das fotos e vídeos (relato aparece inteiro, sem recorte). PDF e áudio ficam só em `media`. */
    mediaItems?: MediaItemDto[];
    pressureScore: number;
    recipientType?: RecipientType;
    recipientId?: string;
    totalSupport: number;
    totalMeToo: number;
    totalComments: number;
    createdAt: string;
    updatedAt: string;
    author?: {
        id: string;
        name: string;
        avatarUrl?: string;
    };
}
export interface PublicTimelineEvent {
    id: string;
    type: string;
    content: string;
    metadata?: Record<string, unknown>;
    createdAt: string;
    /** Pessoa que escreveu. Em ação de instituição ou da moderação vem vazio: quem fala é `actorOrg`. */
    author?: {
        id: string;
        name: string;
    } | null;
    /** Instituição (ou a moderação do Votz) que agiu neste evento. */
    actorOrg?: TimelineActorOrg | null;
}
export interface TimelineActorOrg {
    type: 'POLITICIAN' | 'ENTITY' | 'MODERATION';
    id: string | null;
    name: string;
    avatarUrl?: string | null;
}
/** Avocação como aparece na página pública do relato. */
export interface PublicReportAdvocacy {
    orgType: 'POLITICIAN' | 'ENTITY';
    orgId: string;
    name: string;
    avatarUrl?: string | null;
    subtitle?: string | null;
    message?: string | null;
    promisedFor?: string | null;
    createdAt: string;
    closedAt?: string | null;
    closedReason?: 'WITHDRAWN' | 'MANDATE_ENDED' | null;
}
/** Político ou entidade convocado(a) para acompanhar/se posicionar sobre o relato ou pauta. */
export interface PublicReportInvitation {
    orgType: 'POLITICIAN' | 'ENTITY';
    orgId: string;
    name: string;
    avatarUrl?: string | null;
    subtitle?: string | null;
    advocated: boolean;
    createdAt: string;
}
//# sourceMappingURL=report.d.ts.map