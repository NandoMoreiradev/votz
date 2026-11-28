"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INVITE_COPY = exports.PUBLIC_SITE_URL = exports.PROFILE_ACTION_COPY = void 0;
exports.profileTabLabel = profileTabLabel;
exports.citizenStats = citizenStats;
exports.inviteUrl = inviteUrl;
exports.inviteMessage = inviteMessage;
const profile_view_1 = require("./profile-view");
/** Nomes dos botões do perfil. Quem muda um nome aqui muda nas duas telas. */
exports.PROFILE_ACTION_COPY = {
    follow: 'Seguir',
    following: 'Seguindo',
    report: '+ Criar relato',
    message: 'Mensagem',
    edit: 'Editar perfil',
    invite: 'Convidar pessoas',
};
/** Nome da aba. Relatos de cidadão são os públicos; nas páginas institucionais são os recebidos. */
function profileTabLabel(kind, tab) {
    if (tab === 'reports')
        return kind === 'users' ? 'Relatos públicos' : 'Relatos recebidos';
    return profile_view_1.PROFILE_TAB_LABELS[tab];
}
function formatStat(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('pt-BR') : '—';
}
/** Números do perfil de cidadão, na mesma ordem e com os mesmos nomes no web e no celular. */
function citizenStats(profile, postsTotal) {
    const followers = profile.followersCount ?? 0;
    return [
        { key: 'followers', label: followers === 1 ? 'Seguidor' : 'Seguidores', value: formatStat(followers) },
        { key: 'posts', label: 'Publicações', value: formatStat(postsTotal) },
        { key: 'reports', label: 'Relatos', value: formatStat(profile._count?.reports) },
        { key: 'supports', label: 'Apoios', value: formatStat(profile._count?.votes) },
        { key: 'reputation', label: 'Reputação', value: formatStat(typeof profile.reputation === 'number' ? Math.round(profile.reputation) : null) },
    ];
}
// ── Convidar pessoas ──
/** Endereço do site quando a tela não sabe o próprio (o celular não tem endereço de site). */
exports.PUBLIC_SITE_URL = 'https://votz.com.br';
exports.INVITE_COPY = {
    title: 'Convidar pessoas para o Votz',
    shareText: 'Estou usando o Votz para registrar problemas da nossa cidade e cobrar soluções de órgãos públicos e políticos. Entre também:',
    shareTitle: 'Convite para o Votz',
    copy: 'Copiar',
    copied: 'Copiado!',
    share: 'Compartilhar',
};
/** Link de convite: cadastro com o código de quem convida. */
function inviteUrl(userId, origin = exports.PUBLIC_SITE_URL) {
    const base = origin.replace(/\/+$/, '');
    return userId ? `${base}/cadastro?convite=${encodeURIComponent(userId)}` : `${base}/cadastro`;
}
/** Mensagem pronta para mandar (texto, espaço e link). */
function inviteMessage(url) {
    return `${exports.INVITE_COPY.shareText} ${url}`;
}
//# sourceMappingURL=profile-basics.js.map