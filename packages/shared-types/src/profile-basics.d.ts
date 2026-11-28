import type { ProfileKind, ProfileTab } from './profile-view';
/** Nomes dos botões do perfil. Quem muda um nome aqui muda nas duas telas. */
export declare const PROFILE_ACTION_COPY: {
    readonly follow: "Seguir";
    readonly following: "Seguindo";
    readonly report: "+ Criar relato";
    readonly message: "Mensagem";
    readonly edit: "Editar perfil";
    readonly invite: "Convidar pessoas";
};
/** Nome da aba. Relatos de cidadão são os públicos; nas páginas institucionais são os recebidos. */
export declare function profileTabLabel(kind: ProfileKind, tab: ProfileTab): string;
export interface CitizenStatsInput {
    followersCount?: number | null;
    reputation?: number | null;
    _count?: {
        reports?: number | null;
        votes?: number | null;
    } | null;
}
export interface ProfileStat {
    key: 'followers' | 'posts' | 'reports' | 'supports' | 'reputation';
    label: string;
    /** Valor já formatado em pt-BR; "—" quando ainda não carregou. */
    value: string;
}
/** Números do perfil de cidadão, na mesma ordem e com os mesmos nomes no web e no celular. */
export declare function citizenStats(profile: CitizenStatsInput, postsTotal: number | null | undefined): ProfileStat[];
/** Endereço do site quando a tela não sabe o próprio (o celular não tem endereço de site). */
export declare const PUBLIC_SITE_URL = "https://votz.com.br";
export declare const INVITE_COPY: {
    readonly title: "Convidar pessoas para o Votz";
    readonly shareText: "Estou usando o Votz para registrar problemas da nossa cidade e cobrar soluções de órgãos públicos e políticos. Entre também:";
    readonly shareTitle: "Convite para o Votz";
    readonly copy: "Copiar";
    readonly copied: "Copiado!";
    readonly share: "Compartilhar";
};
/** Link de convite: cadastro com o código de quem convida. */
export declare function inviteUrl(userId: string | null | undefined, origin?: string): string;
/** Mensagem pronta para mandar (texto, espaço e link). */
export declare function inviteMessage(url: string): string;
//# sourceMappingURL=profile-basics.d.ts.map