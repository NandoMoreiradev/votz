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
//# sourceMappingURL=profile-view.d.ts.map