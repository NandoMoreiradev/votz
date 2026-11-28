import type { ProfileKind, ProfileView } from './profile-view';
export type ProfileImageKind = 'cover' | 'photo';
/** Medidas pedidas a quem envia a imagem. A tela mostra o recorte central, igual ao que o público vê. */
export declare const PROFILE_IMAGE_SPECS: {
    readonly cover: {
        readonly width: 1500;
        readonly height: 500;
        readonly ratio: 3;
        readonly maxMb: 5;
    };
    readonly photo: {
        readonly width: 400;
        readonly height: 400;
        readonly ratio: 1;
        readonly maxMb: 5;
    };
};
export declare const PROFILE_IMAGE_TYPES: readonly string[];
export declare const COVER_UPLOAD_PATH = "/storage/upload/cover";
/** Para onde a imagem vai (envio) e em que campo do perfil ela fica salva. */
export declare function profileImageTarget(kind: ProfileKind, image: ProfileImageKind): {
    uploadPath: string;
    field: 'coverUrl' | 'avatarUrl' | 'logoUrl';
};
/** Página com logomarca (entidade e empresa) em vez de foto. */
export declare function usesLogo(kind: ProfileKind): boolean;
export declare const PROFILE_IMAGE_COPY: {
    readonly changeCover: "Alterar capa";
    readonly changePhoto: (kind: ProfileKind) => "Alterar logomarca" | "Alterar foto";
    /** Nome da imagem no título: "Alterar capa", "Alterar foto de perfil", "Alterar logomarca". */
    readonly name: (kind: ProfileKind, image: ProfileImageKind) => "capa" | "logomarca" | "foto de perfil";
    readonly sizeHint: (image: ProfileImageKind) => string;
    readonly formatHint: "Formatos: JPG, PNG ou WebP · até 5 MB";
    readonly cropHint: (image: ProfileImageKind, round: boolean) => "Mostramos o centro da imagem. Deixe o que importa no meio." | "Aparece em círculo. Deixe o rosto ou a marca no centro." | "Aparece em quadrado com cantos arredondados. Deixe a marca no centro.";
    /** Resumo para o celular, onde o recorte já abre na proporção certa. */
    readonly mobileHint: "Capa: 1500 × 500 px (bem larga, 3:1). Foto ou logomarca: 400 × 400 px (quadrada). JPG, PNG ou WebP, até 5 MB. O celular abre o recorte para você ajustar.";
    readonly badType: "Use uma imagem JPG, PNG ou WebP.";
    readonly tooBig: (maxMb: number) => string;
    readonly tooSmall: (image: ProfileImageKind) => string;
    readonly saveFailed: "Não foi possível salvar agora. Confira a conexão e tente de novo.";
    readonly sending: "Enviando…";
};
/** Erro da imagem escolhida (tipo ou tamanho), ou nulo se pode enviar. */
export declare function profileImageError(mimeType: string | null | undefined, bytes: number | null | undefined, image: ProfileImageKind): string | null;
export interface PoliticianEditForm {
    name: string;
    office: string;
    electoralZone: string;
    state: string;
    city: string;
    /** AAAA-MM-DD */
    termStart: string;
    termEnd: string;
    partyId: string;
    website: string;
    /** Foto nova já enviada (ainda não salva no perfil). */
    avatarUrl?: string | null;
}
export interface PoliticianEditSource {
    name: string;
    office: string;
    electoralZone: string;
    state?: string | null;
    city?: string | null;
    termStart: string;
    termEnd: string;
    party: {
        id: string;
    };
    website?: string | null;
    avatarUrl?: string | null;
}
/** Campos do formulário a partir do perfil carregado. */
export declare function politicianEditForm(source: PoliticianEditSource): PoliticianEditForm;
/** Só o que mudou, no formato que a API recebe (PATCH /politicians/:id). Vazio quando nada mudou. */
export declare function politicianEditPayload(source: PoliticianEditSource, form: PoliticianEditForm): Record<string, unknown>;
/** Problema no formulário do político, ou nulo se pode salvar. */
export declare function politicianEditError(form: PoliticianEditForm): string | null;
export declare const POLITICIAN_EDIT_COPY: {
    readonly title: "Editar perfil";
    readonly name: "Nome completo";
    readonly office: "Cargo";
    readonly electoralZone: "Zona eleitoral";
    readonly party: "Partido";
    readonly partySearch: "Buscar partido...";
    readonly partyOption: (abbreviation: string, number: number) => string;
    readonly termStart: "Início do mandato";
    readonly termEnd: "Fim do mandato";
    readonly datePlaceholder: "AAAA-MM-DD";
    readonly city: "Cidade";
    readonly state: "Estado (UF)";
    readonly website: "Site ou perfil oficial";
    readonly photoSent: "Foto enviada.";
    readonly photoFailed: "Falha ao enviar foto. Tente novamente.";
    readonly save: "Salvar alterações";
    readonly saving: "Salvando...";
    readonly saveFailed: "Erro ao salvar. Verifique os campos e tente novamente.";
    readonly notFound: "Político não encontrado.";
    readonly forbidden: "Você não tem permissão para editar este perfil.";
    readonly forbiddenHint: "Para editar, atue como este político em \"Atuar como\".";
};
/** Tipos de entidade na edição (o hospital inclui UBS, como no cadastro). */
export declare const ENTITY_TYPE_EDIT_OPTIONS: readonly {
    value: string;
    label: string;
}[];
/** Categorias com prazo de resposta próprio na entidade. */
export declare const ENTITY_SLA_CATEGORIES: readonly {
    key: string;
    label: string;
}[];
export declare const ENTITY_SLA_MAX_HOURS = 8760;
export interface EntityEditForm {
    legalName: string;
    type: string;
    city: string;
    state: string;
    website: string;
    /** Horas digitadas por categoria (texto, como no campo). */
    slaHours: Record<string, string>;
    logoUrl?: string | null;
}
export interface EntityEditSource {
    legalName: string;
    type: string;
    city?: string | null;
    state?: string | null;
    website?: string | null;
    slaHours?: Record<string, number> | null;
}
export declare function entityEditForm(source: EntityEditSource): EntityEditForm;
/** Prazos válidos (inteiros de 1 a 8760 horas). Campos vazios ou inválidos ficam de fora. */
export declare function parseSlaHours(slaHours: Record<string, string>): Record<string, number>;
/** Só o que mudou (PATCH /entities/:id). Os prazos vão sempre que houver algum preenchido, como no web. */
export declare function entityEditPayload(source: EntityEditSource, form: EntityEditForm): Record<string, unknown>;
export declare function entityEditError(form: EntityEditForm): string | null;
export declare const ENTITY_EDIT_COPY: {
    readonly title: "Editar perfil";
    readonly legalName: "Razão social";
    readonly type: "Tipo";
    readonly city: "Cidade";
    readonly state: "Estado (UF)";
    readonly website: "Site oficial";
    readonly slaTitle: "Prazo de resposta (horas por categoria)";
    readonly slaPlaceholder: "48";
    readonly logoSent: "Logo enviada.";
    readonly logoFailed: "Falha ao enviar logo. Tente novamente.";
    readonly save: "Salvar alterações";
    readonly saving: "Salvando...";
    readonly saveFailed: "Erro ao salvar. Verifique os campos e tente novamente.";
    readonly notFound: "Entidade não encontrada.";
    readonly forbidden: "Você não tem permissão para editar este perfil.";
    readonly forbiddenHint: "Para editar, atue como esta entidade em \"Atuar como\".";
};
export type ClaimKind = 'politicians' | 'entities';
export declare const CLAIM_DOC_TYPES: readonly string[];
export declare const CLAIM_DOC_MAX_MB = 10;
export declare const CLAIM_DOC_UPLOAD_PATH = "/storage/upload/verification-doc";
export declare function claimDocError(mimeType: string | null | undefined, bytes: number | null | undefined): string | null;
/** Corpo do pedido (POST /registration-requests). */
export declare function claimRequestBody(kind: ClaimKind, id: string, docs: {
    selfieWithId: string | null;
    secondDoc: string | null;
}, note: string): {
    type: string;
    claimTargetId: string;
    payload: {
        documents: {
            secondDoc?: string | undefined;
            selfieWithId?: string | undefined;
        };
    };
    note: string | undefined;
};
export declare const CLAIM_NOTE_MAX = 500;
export declare const CLAIM_COPY: {
    readonly button: "Reivindicar perfil";
    readonly title: "Reivindicar perfil";
    readonly description: (kind: ClaimKind) => string;
    readonly secure: "Todos os documentos são armazenados com segurança e visíveis apenas pela equipe de moderação do Votz.";
    readonly docsTitle: "Documentos de verificação";
    readonly selfieLabel: "Selfie segurando o RG ou CNH";
    readonly selfieHint: "Foto do rosto + documento aberto ao lado, bem iluminada.";
    readonly secondDocLabel: (kind: ClaimKind) => "Título de Eleitor ou comprovante de mandato" | "CNPJ na Receita Federal, portaria de nomeação ou credencial oficial";
    readonly secondDocHint: (kind: ClaimKind) => "Frente do título ou comprovante de situação eleitoral." | "Documento que comprove sua representação desta entidade.";
    readonly required: "obrigatório";
    readonly pick: "Clique ou toque para selecionar";
    readonly replace: "Substituir";
    readonly sent: "Arquivo enviado";
    readonly formats: "JPEG, PNG, WebP ou PDF · máx. 10 MB";
    readonly uploading: "Enviando…";
    readonly uploadFailed: "Erro ao enviar. Tente novamente.";
    readonly noteLabel: "Contexto adicional";
    readonly noteOptional: "(opcional)";
    readonly notePlaceholder: "Cargo, vínculo, link para página oficial, etc.";
    readonly submit: "Enviar solicitação";
    readonly submitting: "Enviando…";
    readonly submitFailed: "Erro ao enviar. Tente novamente.";
    readonly success: "Solicitação enviada! Nossa equipe vai revisar em até 48 horas. Você receberá um e-mail com o resultado.";
    readonly loginNeeded: "Você precisa estar logado para reivindicar um perfil.";
    readonly login: "Entrar";
    readonly back: "Voltar ao perfil";
};
/** Aviso para quem administra a página mas está atuando como outro perfil. */
export declare const ORG_SWITCH_COPY: {
    /** O que a pessoa poderá fazer depois de trocar ("responder ou gerenciar"). */
    readonly action: (kind: ProfileKind) => string;
    readonly prompt: (kind: ProfileKind, orgName: string) => string;
    readonly button: "Trocar perfil";
};
export type OwnerShortcutId = 'new-proposal' | 'entity-sla';
export declare const OWNER_SHORTCUT_LABELS: Record<OwnerShortcutId, string>;
/**
 * Atalhos de quem administra a página, os mesmos no web e no celular. O "Painel de dados" do web
 * fica fora desta lista: ele ainda não existe no celular (decisão D4 do pareamento dos perfis).
 */
export declare function ownerShortcuts(kind: ProfileKind, view: Pick<ProfileView, 'showOwnerShortcuts' | 'showNewProposal'>): OwnerShortcutId[];
//# sourceMappingURL=org-admin.d.ts.map