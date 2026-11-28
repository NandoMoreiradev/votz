"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ACCOUNT_PRIVACY_COPY = exports.MIN_AGE = exports.PRIVACY_VERSION = exports.TERMS_VERSION = void 0;
exports.TERMS_VERSION = '2026-11-14';
exports.PRIVACY_VERSION = '2026-11-14';
exports.MIN_AGE = 18;
/** Textos de "Privacidade e dados" (LGPD): baixar meus dados e encerrar a conta. Iguais no web e no celular. */
exports.ACCOUNT_PRIVACY_COPY = {
    title: 'Privacidade e dados',
    intro: 'Você tem o direito de acessar, portar e apagar seus dados pessoais conforme a LGPD (Lei nº 13.709/2018).',
    exportLabel: 'Exportar meus dados',
    exportHint: 'Receba um arquivo JSON com todos os seus dados: perfil, relatos, comentários, votos e notificações. O link chega por e-mail em até 5 minutos.',
    exportAction: 'Solicitar exportação',
    exportPending: 'Aguarde…',
    exportSuccess: 'Solicitação enviada! Você receberá um e-mail em breve com o link de download.',
    exportError: 'Erro ao solicitar exportação. Tente novamente.',
    deleteLabel: 'Encerrar minha conta',
    deleteHint: 'Remove seus dados pessoais permanentemente. Seus relatos públicos serão anonimizados — o registro cívico é preservado, sua identidade não. Essa ação não pode ser desfeita.',
    deleteAction: 'Encerrar conta',
    deleteTitle: 'Encerrar conta',
    deleteWarning: 'Esta ação é permanente e irreversível. Seus dados pessoais serão removidos e seus relatos serão anonimizados.',
    deleteConfirmPassword: 'Digite sua senha para confirmar.',
    deleteEmptyEmail: 'Digite seu e-mail para confirmar.',
    deleteConfirmEmail: (email) => `Sua conta usa login pelo Google. Digite seu e-mail (${email}) para confirmar.`,
    deletePasswordPlaceholder: 'Sua senha atual',
    deleteEmailPlaceholder: 'Seu e-mail cadastrado',
    deleteCancel: 'Cancelar',
    deleteConfirm: 'Confirmar encerramento',
    deletePending: 'Encerrando…',
    deleteErrorPassword: 'Erro ao encerrar conta. Verifique sua senha e tente novamente.',
    deleteErrorEmail: 'Erro ao encerrar conta. Verifique seu e-mail e tente novamente.',
};
//# sourceMappingURL=legal.js.map