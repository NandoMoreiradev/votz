"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REPORT_MAX_INVITATIONS = void 0;
exports.formatReportProtocol = formatReportProtocol;
exports.parseProtocolNumberQuery = parseProtocolNumberQuery;
exports.REPORT_MAX_INVITATIONS = 20;
/**
 * Formata o número sequencial de protocolo de um relato no padrão `VTZ-AAAA-NNNNNN`
 * (ex.: `VTZ-2026-000042`). Acima de 999.999 cresce naturalmente sem truncar.
 */
function formatReportProtocol(protocolNumber, createdAt, fallbackId) {
    if (typeof protocolNumber === 'number' && Number.isFinite(protocolNumber) && protocolNumber > 0) {
        let year;
        if (createdAt) {
            const d = createdAt instanceof Date ? createdAt : new Date(createdAt);
            if (!Number.isNaN(d.getTime())) {
                const spYear = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(d));
                year = Number.isFinite(spYear) ? spYear : d.getUTCFullYear();
            }
            else {
                year = new Date().getUTCFullYear();
            }
        }
        else {
            year = new Date().getUTCFullYear();
        }
        return `VTZ-${year}-${String(Math.trunc(protocolNumber)).padStart(6, '0')}`;
    }
    return fallbackId ? fallbackId.slice(0, 8).toUpperCase() : '—';
}
/**
 * Extrai o número inteiro de protocolo de uma string de busca.
 * Aceita: `VTZ-2026-000042`, `#VTZ-2026-000042`, `#42`, `000042`, `42`.
 * Retorna `null` se não for uma busca de protocolo válida.
 */
function parseProtocolNumberQuery(raw) {
    if (!raw)
        return null;
    const trimmed = raw.trim().replace(/^#/, '').trim();
    if (!trimmed)
        return null;
    const fullMatch = /^VTZ-\d{4}-(\d+)$/i.exec(trimmed);
    if (fullMatch) {
        const n = Number.parseInt(fullMatch[1], 10);
        return Number.isSafeInteger(n) && n > 0 && n <= 2_147_483_647 ? n : null;
    }
    if (/^\d{1,10}$/.test(trimmed)) {
        const n = Number.parseInt(trimmed, 10);
        return Number.isSafeInteger(n) && n > 0 && n <= 2_147_483_647 ? n : null;
    }
    return null;
}
//# sourceMappingURL=report.js.map