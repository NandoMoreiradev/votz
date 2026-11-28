"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROPOSTA_STATUS_LABELS = exports.PropostaEventType = exports.PropostaStatus = void 0;
var PropostaStatus;
(function (PropostaStatus) {
    PropostaStatus["DRAFT"] = "DRAFT";
    PropostaStatus["PRESENTED"] = "PRESENTED";
    PropostaStatus["IN_VOTE"] = "IN_VOTE";
    PropostaStatus["APPROVED"] = "APPROVED";
    PropostaStatus["REJECTED"] = "REJECTED";
    PropostaStatus["ARCHIVED"] = "ARCHIVED";
})(PropostaStatus || (exports.PropostaStatus = PropostaStatus = {}));
var PropostaEventType;
(function (PropostaEventType) {
    PropostaEventType["CREATED"] = "CREATED";
    PropostaEventType["STATUS_CHANGED"] = "STATUS_CHANGED";
    PropostaEventType["UPDATED"] = "UPDATED";
})(PropostaEventType || (exports.PropostaEventType = PropostaEventType = {}));
/** Nome de cada situação da proposta, igual no web e no celular. */
exports.PROPOSTA_STATUS_LABELS = {
    [PropostaStatus.DRAFT]: 'Rascunho',
    [PropostaStatus.PRESENTED]: 'Apresentada',
    [PropostaStatus.IN_VOTE]: 'Em votação',
    [PropostaStatus.APPROVED]: 'Aprovada',
    [PropostaStatus.REJECTED]: 'Rejeitada',
    [PropostaStatus.ARCHIVED]: 'Arquivada',
};
//# sourceMappingURL=proposta.js.map