/**
 * Regras das telas de perfil (cidadão, político, entidade e empresa), iguais no web e no celular.
 *
 * Web e celular só desenham: quem decide o que aparece (seguir, mensagem, relatar, editar,
 * reivindicar, abas) é esta função. Mudou uma regra aqui, mudou nas duas plataformas.
 */
export type ProfileKind = 'users' | 'politicians' | 'entities' | 'companies';
export type ProfileOrgType = 'POLITICIAN' | 'ENTITY' | 'COMPANY';
export type PoliticianMandateStatus = 'ATIVO' | 'ENCERRADO' | 'AFASTADO';
export type ProfileTab = 'posts' | 'reports' | 'propostas' | 'debates';
export declare const PROFILE_ORG_TYPE: Record<Exclude<ProfileKind, 'users'>, ProfileOrgType>;
export declare const PROFILE_KIND_BY_ORG_TYPE: Record<ProfileOrgType, Exclude<ProfileKind, 'users'>>;
/** Abas de cada tipo de perfil, na ordem em que aparecem. */
export declare const PROFILE_TABS: Record<ProfileKind, readonly ProfileTab[]>;
export declare const PROFILE_TAB_LABELS: Record<ProfileTab, string>;
/** Texto mostrado quando não dá para mandar relato a um político fora do exercício do mandato. */
export declare const REPORT_BLOCKED_REASON: Record<Exclude<PoliticianMandateStatus, 'ATIVO'>, string>;
export interface ProfileViewerContext {
    /** Pessoa logada; nulo para visitante. */
    userId: string | null;
    /** Perfil institucional em que a pessoa está atuando agora (nulo = perfil pessoal). */
    activeContext?: {
        type: string;
        id: string;
    } | null;
    /** Perfis institucionais que a pessoa administra (atuando ou não). */
    orgs?: readonly {
        type: string;
        id: string;
    }[] | null;
    /** Mensagens entre cidadãos ligadas para esta conta. */
    messagingEnabled?: boolean;
}
export interface ProfileViewSubject {
    kind: ProfileKind;
    id: string;
    verified?: boolean | null;
    /** Só para político: situação do mandato. Sem valor, conta como ATIVO. */
    status?: PoliticianMandateStatus | string | null;
}
export interface ProfileView {
    /** Quem vê é o dono: o próprio cidadão, ou alguém atuando como esta página. */
    isManager: boolean;
    /** A pessoa administra esta página, mas está atuando como outro perfil. */
    showSwitchPrompt: boolean;
    showFollow: boolean;
    /** Botão de mensagem (cidadão: conversa direta; página: caixa da página). */
    showMessage: boolean;
    /** Relatar para este perfil (cidadão não recebe relato). */
    report: {
        visible: boolean;
        enabled: boolean;
        disabledReason: string | null;
    };
    showEdit: boolean;
    /** Trocar capa e foto/logo direto no perfil. */
    showImageEdit: boolean;
    /** "Reivindicar perfil": só político e entidade ainda não verificados. */
    showClaim: boolean;
    /** Atalhos de quem administra: painel de dados, prazos, nova proposta. */
    showOwnerShortcuts: boolean;
    /** "Nova proposta" só para político em exercício. */
    showNewProposal: boolean;
    tabs: readonly ProfileTab[];
    /** Mandato fora de exercício: perfil mostra o aviso e o Mandatômetro vira registro histórico. */
    mandateEnded: boolean;
}
export declare function isActiveMandate(status: string | null | undefined): boolean;
/** Quem vê este perfil é o dono dele, no contexto em que está atuando agora. */
export declare function isProfileManager(subject: Pick<ProfileViewSubject, 'kind' | 'id'>, viewer: ProfileViewerContext): boolean;
export declare function profileView(subject: ProfileViewSubject, viewer: ProfileViewerContext): ProfileView;
export type ProfileTone = 'positive' | 'warning' | 'action' | 'info' | 'muted';
/** Cor de uma taxa: quanto maior melhor (resposta, resolução) ou quanto menor melhor (contestação). */
export declare function rateTone(value: number, direction?: 'higherIsBetter' | 'lowerIsBetter'): ProfileTone;
/** Quanto do mandato já passou, de 0 a 100. */
export declare function mandateProgress(termStart: string, termEnd: string, now?: number): number;
/** Data como aparece no perfil: "jan. de 2024". */
export declare function formatProfileMonth(iso: string): string;
export declare const REPORT_STATUS_FILTERS: readonly [{
    readonly label: "Todos";
    readonly value: "";
}, {
    readonly label: "Abertos";
    readonly value: "OPEN";
}, {
    readonly label: "Em andamento";
    readonly value: "IN_PROGRESS";
}, {
    readonly label: "Resolvidos";
    readonly value: "RESOLVED";
}];
export declare const REPORT_PERIOD_FILTERS: readonly [{
    readonly label: "Todos";
    readonly days: 0;
}, {
    readonly label: "30 dias";
    readonly days: 30;
}, {
    readonly label: "3 meses";
    readonly days: 90;
}, {
    readonly label: "6 meses";
    readonly days: 180;
}, {
    readonly label: "1 ano";
    readonly days: 365;
}];
/**
 * Início do período para o filtro de relatos (`from` da API); 0 = sem filtro.
 * Arredonda para o começo do dia (UTC): assim o valor não muda a cada desenho da tela e a
 * consulta não é refeita sem parar (o `from` faz parte da chave do cache).
 */
export declare function periodToFrom(days: number, now?: number): string | undefined;
export declare const PROPOSTA_STATUS_FILTERS: readonly [{
    readonly label: "Todas";
    readonly value: "";
}, {
    readonly label: "Rascunhos";
    readonly value: "DRAFT";
}, {
    readonly label: "Apresentadas";
    readonly value: "PRESENTED";
}, {
    readonly label: "Em votação";
    readonly value: "IN_VOTE";
}, {
    readonly label: "Aprovadas";
    readonly value: "APPROVED";
}];
export declare const PUBLIC_ANALYTICS_PERIODS: readonly [{
    readonly value: "7d";
    readonly label: "Últimos 7 dias";
}, {
    readonly value: "30d";
    readonly label: "Últimos 30 dias";
}, {
    readonly value: "90d";
    readonly label: "Últimos 90 dias";
}, {
    readonly value: "365d";
    readonly label: "Últimos 12 meses";
}];
export interface MandatometerCounts {
    total: number;
    resolved: number;
    inProgress: number;
    open: number;
    disputed: number;
}
/** Os cinco números do Mandatômetro, na ordem e com as cores do web. `pct` = barra de proporção. */
export declare function mandatometerTiles(m: MandatometerCounts | null | undefined): {
    key: string;
    label: string;
    value: number;
    tone: ProfileTone;
    pct?: number;
}[];
export interface CommitmentCounts {
    total: number;
    fulfilled: number;
    inProgress: number;
    overdue: number;
    withdrawn: number;
    abandoned: number;
}
export declare function commitmentTiles(c: CommitmentCounts): {
    key: string;
    label: string;
    value: number;
    tone: ProfileTone;
}[];
/** Frases sobre a qualidade das resoluções do político (só as que têm base para aparecer). */
export declare function commitmentFacts(m: {
    resolved: number;
    disputesUpheld?: number;
    commitments?: CommitmentCounts | null;
}, metrics: {
    commitmentRate?: number;
    confirmedRate?: number;
    disputesUpheldRate?: number;
} | null | undefined): string[];
export declare const MANDATOMETER_COPY: {
    readonly title: "Mandatômetro";
    readonly subtitle: (name: string) => string;
    readonly rates: {
        readonly response: "Respondidos";
        readonly resolution: "Resolvidos";
        readonly contestation: "Contestados";
    };
    readonly commitmentsTitle: "Compromissos assumidos";
    readonly commitmentsSubtitle: "Relatos que este político avocou: assumiu em público o compromisso de acompanhar até a solução, mesmo quando o problema era de outro órgão.";
    readonly progressActive: "Progresso do mandato";
    readonly progressEnded: "Período do mandato";
    readonly progressDone: (pct: number) => string;
    readonly ended: "Encerrado";
    readonly endedBanner: (termEnd: string) => string;
    readonly awayBanner: "Político afastado do exercício do mandato.";
    readonly term: (termStart: string, termEnd: string) => string;
    readonly statusTag: Record<string, string>;
    readonly partyTitle: "Partido";
    readonly partyNumber: (n: number) => string;
    readonly volumeTitle: "Volume mensal";
    readonly topCategoriesTitle: "Mais reclamados";
    readonly emptyReports: "Nenhum relato direcionado a este político ainda.";
    readonly emptyPropostas: "Nenhuma proposta publicada ainda.";
    readonly emptyPropostasFiltered: "Nenhuma proposta com este status.";
    readonly emptyDebates: "Nenhum debate registrado ainda.";
};
export declare const TRANSPARENCY_COPY: {
    readonly title: "Indicadores públicos de atendimento";
    readonly loading: "Carregando indicadores públicos de transparência...";
    readonly suppressed: (min: number) => string;
    readonly volume: "Volume";
    readonly resolution: "Resolução";
    readonly firstResponse: "1ª resposta (p50)";
    readonly responseRate: "Taxa de resposta";
    readonly sample: (size: number | null, version: string) => string;
};
/** Filtros de situação dos relatos recebidos por entidade e empresa (incluem Contestados, como no web). */
export declare const ORG_REPORT_STATUS_FILTERS: readonly [{
    readonly label: "Todos";
    readonly value: "";
}, {
    readonly label: "Abertos";
    readonly value: "OPEN";
}, {
    readonly label: "Em andamento";
    readonly value: "IN_PROGRESS";
}, {
    readonly label: "Resolvidos";
    readonly value: "RESOLVED";
}, {
    readonly label: "Contestados";
    readonly value: "DISPUTED";
}];
/** Filtros da lista de relatos de cada tipo de perfil. */
export declare function reportFilters(kind: ProfileKind): {
    status: readonly {
        label: string;
        value: string;
    }[];
    period: boolean;
};
export declare const ENTITY_TYPE_LABELS: Record<string, string>;
export declare const COMPANY_SECTOR_LABELS: Record<string, string>;
export declare const COMPANY_SIZE_LABELS: Record<string, string>;
/** CNPJ com pontuação (00.000.000/0000-00); devolve null quando não há CNPJ. */
export declare function formatCnpj(cnpj: string | null | undefined): string | null;
export interface OrgReportStats {
    total: number;
    resolved: number;
    byStatus?: Record<string, number>;
}
/** Quadro "Desempenho" de entidade e empresa: total, em aberto, em andamento e resolvidos (com %). */
export declare function orgPerformanceTiles(stats: OrgReportStats | null | undefined): {
    key: string;
    label: string;
    value: number;
    tone: ProfileTone;
    pct?: number;
}[];
/** Cor do Votz Score: 70 ou mais é bom, de 40 a 69 é regular, abaixo de 40 é ruim. */
export declare function votzScoreTone(score: number): ProfileTone;
/** Frase que explica o Votz Score ao cidadão. */
export declare function votzScoreText(kind: 'entities' | 'companies', score: number): string;
/** Prazos de resposta por categoria (entidade), na ordem em que a entidade configurou. */
export declare function slaRows(slaHours: Record<string, number> | null | undefined): {
    category: string;
    label: string;
    hours: number;
}[];
/** Pressão do relato: barra de 0 a 200 pontos, vermelha a partir de 120 e amarela a partir de 60. */
export declare const PRESSURE_MAX = 200;
export declare function pressureTone(score: number): ProfileTone;
export declare function pressurePct(score: number): number;
export declare const ORG_PROFILE_COPY: {
    readonly performanceTitle: "Desempenho";
    readonly performanceSubtitle: (name: string) => string;
    readonly scoreTitle: "Votz Score";
    readonly volumeTitle: "Volume mensal";
    readonly topCategoriesTitle: "Mais reclamados";
    readonly entitySlaTitle: "Prazo de resposta";
    readonly companySlaTitle: "SLA de resposta";
    readonly companySlaMax: (hours: number) => string;
    readonly branchesTitle: "Unidades";
    readonly verifiedFemale: "✓ Verificada";
    readonly pressure: "Pressão";
    readonly pressurePoints: (score: number) => string;
    readonly emptyReports: (kind: ProfileKind, filtered: boolean) => "Nenhum relato direcionado a este político ainda." | "Nenhum relato com este status." | "Nenhum relato direcionado a esta entidade ainda." | "Nenhum relato direcionado a esta empresa ainda." | "Nenhum relato por aqui";
};
/** Textos de carregamento e erro das telas de perfil (os mesmos do celular). */
export declare const PROFILE_LOAD_COPY: {
    readonly openFailed: "Não foi possível abrir";
    readonly listFailed: "Não foi possível carregar";
    readonly retry: "Tentar novamente";
    readonly notFound: Record<ProfileKind, string>;
    readonly emptyPosts: "Nenhuma publicação ainda";
};
//# sourceMappingURL=profile-view.d.ts.map