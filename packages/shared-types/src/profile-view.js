"use strict";
/**
 * Regras das telas de perfil (cidadão, político, entidade e empresa), iguais no web e no celular.
 *
 * Web e celular só desenham: quem decide o que aparece (seguir, mensagem, relatar, editar,
 * reivindicar, abas) é esta função. Mudou uma regra aqui, mudou nas duas plataformas.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.REPORT_BLOCKED_REASON = exports.PROFILE_TAB_LABELS = exports.PROFILE_TABS = exports.PROFILE_KIND_BY_ORG_TYPE = exports.PROFILE_ORG_TYPE = void 0;
exports.isActiveMandate = isActiveMandate;
exports.isProfileManager = isProfileManager;
exports.profileView = profileView;
exports.PROFILE_ORG_TYPE = {
    politicians: 'POLITICIAN',
    entities: 'ENTITY',
    companies: 'COMPANY',
};
exports.PROFILE_KIND_BY_ORG_TYPE = {
    POLITICIAN: 'politicians',
    ENTITY: 'entities',
    COMPANY: 'companies',
};
/** Abas de cada tipo de perfil, na ordem em que aparecem. */
exports.PROFILE_TABS = {
    users: ['posts', 'reports'],
    politicians: ['reports', 'posts', 'propostas', 'debates'],
    entities: ['reports', 'posts'],
    companies: ['reports', 'posts'],
};
exports.PROFILE_TAB_LABELS = {
    posts: 'Publicações',
    reports: 'Relatos',
    propostas: 'Propostas',
    debates: 'Debates',
};
/** Texto mostrado quando não dá para mandar relato a um político fora do exercício do mandato. */
exports.REPORT_BLOCKED_REASON = {
    ENCERRADO: 'O mandato terminou. Não dá para mandar relato novo a este político.',
    AFASTADO: 'Este político está afastado do mandato. Não dá para mandar relato novo agora.',
};
function isActiveMandate(status) {
    return !status || status === 'ATIVO';
}
/** Quem vê este perfil é o dono dele, no contexto em que está atuando agora. */
function isProfileManager(subject, viewer) {
    if (!viewer.userId)
        return false;
    if (subject.kind === 'users')
        return viewer.userId === subject.id;
    const orgType = exports.PROFILE_ORG_TYPE[subject.kind];
    return viewer.activeContext?.type === orgType && viewer.activeContext.id === subject.id;
}
function profileView(subject, viewer) {
    const loggedIn = !!viewer.userId;
    const isUser = subject.kind === 'users';
    const isManager = isProfileManager(subject, viewer);
    const orgType = subject.kind === 'users' ? null : exports.PROFILE_ORG_TYPE[subject.kind];
    const managesPage = !!orgType && !!viewer.orgs?.some((org) => org.type === orgType && org.id === subject.id);
    const activeMandate = subject.kind !== 'politicians' || isActiveMandate(subject.status);
    const blockedStatus = activeMandate ? null : subject.status;
    return {
        isManager,
        showSwitchPrompt: !isManager && managesPage,
        showFollow: !isManager,
        showMessage: loggedIn && !isManager && (!isUser || !!viewer.messagingEnabled),
        report: {
            visible: !isUser,
            enabled: !isUser && activeMandate,
            disabledReason: blockedStatus ? (exports.REPORT_BLOCKED_REASON[blockedStatus] ?? exports.REPORT_BLOCKED_REASON.ENCERRADO) : null,
        },
        showEdit: isManager,
        showImageEdit: isManager,
        showClaim: (subject.kind === 'politicians' || subject.kind === 'entities') && loggedIn && !isManager && !subject.verified,
        showOwnerShortcuts: isManager && !isUser,
        showNewProposal: isManager && subject.kind === 'politicians' && activeMandate,
        tabs: exports.PROFILE_TABS[subject.kind],
        mandateEnded: subject.kind === 'politicians' && !activeMandate,
    };
}
//# sourceMappingURL=profile-view.js.map