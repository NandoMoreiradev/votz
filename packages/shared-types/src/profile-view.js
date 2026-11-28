"use strict";
/**
 * Regras das telas de perfil (cidadão, político, entidade e empresa), iguais no web e no celular.
 *
 * Web e celular só desenham: quem decide o que aparece (seguir, mensagem, relatar, editar,
 * reivindicar, abas) é esta função. Mudou uma regra aqui, mudou nas duas plataformas.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRANSPARENCY_COPY = exports.MANDATOMETER_COPY = exports.PUBLIC_ANALYTICS_PERIODS = exports.PROPOSTA_STATUS_FILTERS = exports.REPORT_PERIOD_FILTERS = exports.REPORT_STATUS_FILTERS = exports.REPORT_BLOCKED_REASON = exports.PROFILE_TAB_LABELS = exports.PROFILE_TABS = exports.PROFILE_KIND_BY_ORG_TYPE = exports.PROFILE_ORG_TYPE = void 0;
exports.isActiveMandate = isActiveMandate;
exports.isProfileManager = isProfileManager;
exports.profileView = profileView;
exports.rateTone = rateTone;
exports.mandateProgress = mandateProgress;
exports.formatProfileMonth = formatProfileMonth;
exports.periodToFrom = periodToFrom;
exports.mandatometerTiles = mandatometerTiles;
exports.commitmentTiles = commitmentTiles;
exports.commitmentFacts = commitmentFacts;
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
/** Cor de uma taxa: quanto maior melhor (resposta, resolução) ou quanto menor melhor (contestação). */
function rateTone(value, direction = 'higherIsBetter') {
    if (direction === 'lowerIsBetter')
        return value <= 10 ? 'positive' : value <= 30 ? 'warning' : 'action';
    return value >= 70 ? 'positive' : value >= 40 ? 'warning' : 'action';
}
/** Quanto do mandato já passou, de 0 a 100. */
function mandateProgress(termStart, termEnd, now = Date.now()) {
    const start = new Date(termStart).getTime();
    const end = new Date(termEnd).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
        return 0;
    if (now <= start)
        return 0;
    if (now >= end)
        return 100;
    return Math.round(((now - start) / (end - start)) * 100);
}
/** Data como aparece no perfil: "jan. de 2024". */
function formatProfileMonth(iso) {
    return new Date(iso).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
}
exports.REPORT_STATUS_FILTERS = [
    { label: 'Todos', value: '' },
    { label: 'Abertos', value: 'OPEN' },
    { label: 'Em andamento', value: 'IN_PROGRESS' },
    { label: 'Resolvidos', value: 'RESOLVED' },
];
exports.REPORT_PERIOD_FILTERS = [
    { label: 'Todos', days: 0 },
    { label: '30 dias', days: 30 },
    { label: '3 meses', days: 90 },
    { label: '6 meses', days: 180 },
    { label: '1 ano', days: 365 },
];
/** Início do período para o filtro de relatos (`from` da API); 0 = sem filtro. */
function periodToFrom(days, now = Date.now()) {
    if (!days)
        return undefined;
    return new Date(now - days * 86_400_000).toISOString();
}
exports.PROPOSTA_STATUS_FILTERS = [
    { label: 'Todas', value: '' },
    { label: 'Rascunhos', value: 'DRAFT' },
    { label: 'Apresentadas', value: 'PRESENTED' },
    { label: 'Em votação', value: 'IN_VOTE' },
    { label: 'Aprovadas', value: 'APPROVED' },
];
exports.PUBLIC_ANALYTICS_PERIODS = [
    { value: '7d', label: 'Últimos 7 dias' },
    { value: '30d', label: 'Últimos 30 dias' },
    { value: '90d', label: 'Últimos 90 dias' },
    { value: '365d', label: 'Últimos 12 meses' },
];
/** Os cinco números do Mandatômetro, na ordem e com as cores do web. `pct` = barra de proporção. */
function mandatometerTiles(m) {
    const total = m?.total ?? 0;
    const share = (value) => (total > 0 ? Math.round((value / total) * 100) : 0);
    return [
        { key: 'total', label: 'Total', value: total, tone: 'muted' },
        { key: 'resolved', label: 'Resolvidos', value: m?.resolved ?? 0, tone: 'positive' },
        { key: 'inProgress', label: 'Em andamento', value: m?.inProgress ?? 0, tone: 'info' },
        { key: 'open', label: 'Sem resposta', value: m?.open ?? 0, tone: 'action', pct: share(m?.open ?? 0) },
        { key: 'disputed', label: 'Contestados', value: m?.disputed ?? 0, tone: 'warning', pct: share(m?.disputed ?? 0) },
    ];
}
function commitmentTiles(c) {
    return [
        { key: 'total', label: 'Avocados', value: c.total, tone: 'muted' },
        { key: 'fulfilled', label: 'Cumpridos (resolvidos)', value: c.fulfilled, tone: 'positive' },
        { key: 'inProgress', label: 'Em acompanhamento', value: c.inProgress, tone: 'info' },
        { key: 'overdue', label: 'Com prazo vencido', value: c.overdue, tone: 'warning' },
        { key: 'gaveUp', label: 'Desistiu ou deixou sem solução', value: c.withdrawn + c.abandoned, tone: 'action' },
    ];
}
/** Frases sobre a qualidade das resoluções do político (só as que têm base para aparecer). */
function commitmentFacts(m, metrics) {
    if (!metrics)
        return [];
    const facts = [];
    const c = m.commitments;
    if (c && typeof metrics.commitmentRate === 'number' && c.total - c.inProgress > 0) {
        facts.push(`${metrics.commitmentRate}% dos compromissos já encerrados foram cumpridos.`);
    }
    if (typeof metrics.confirmedRate === 'number' && m.resolved > 0) {
        facts.push(`Em ${metrics.confirmedRate}% dos relatos resolvidos, quem fez o relato confirmou a solução.`);
    }
    if (typeof metrics.disputesUpheldRate === 'number' && (m.disputesUpheld ?? 0) > 0) {
        facts.push(`${metrics.disputesUpheldRate}% das contestações foram aceitas pela moderação (o relato voltou a andar).`);
    }
    return facts;
}
exports.MANDATOMETER_COPY = {
    title: 'Mandatômetro',
    subtitle: (name) => `Como ${name} tem respondido aos relatos dos cidadãos.`,
    rates: { response: 'Respondidos', resolution: 'Resolvidos', contestation: 'Contestados' },
    commitmentsTitle: 'Compromissos assumidos',
    commitmentsSubtitle: 'Relatos que este político avocou: assumiu em público o compromisso de acompanhar até a solução, mesmo quando o problema era de outro órgão.',
    progressActive: 'Progresso do mandato',
    progressEnded: 'Período do mandato',
    progressDone: (pct) => `${pct}% cumprido`,
    ended: 'Encerrado',
    endedBanner: (termEnd) => `Mandato encerrado em ${formatProfileMonth(termEnd)}. Os dados do Mandatômetro abaixo refletem o registro histórico do período de exercício.`,
    awayBanner: 'Político afastado do exercício do mandato.',
    term: (termStart, termEnd) => `Mandato: ${formatProfileMonth(termStart)} → ${formatProfileMonth(termEnd)}`,
    statusTag: { ENCERRADO: 'Mandato Encerrado', AFASTADO: 'Afastado' },
    partyTitle: 'Partido',
    partyNumber: (n) => `Número eleitoral: ${n}`,
    volumeTitle: 'Volume mensal',
    topCategoriesTitle: 'Mais reclamados',
    emptyReports: 'Nenhum relato direcionado a este político ainda.',
    emptyPropostas: 'Nenhuma proposta publicada ainda.',
    emptyPropostasFiltered: 'Nenhuma proposta com este status.',
    emptyDebates: 'Nenhum debate registrado ainda.',
};
exports.TRANSPARENCY_COPY = {
    title: 'Indicadores públicos de atendimento',
    loading: 'Carregando indicadores públicos de transparência...',
    suppressed: (min) => `Poucos relatos para mostrar com segurança neste recorte (mínimo de ${min} relatos por k-anonimato).`,
    volume: 'Volume',
    resolution: 'Resolução',
    firstResponse: '1ª resposta (p50)',
    responseRate: 'Taxa de resposta',
    sample: (size, version) => `Amostra: ${size ?? '<10'} · Definição ${version}`,
};
//# sourceMappingURL=profile-view.js.map