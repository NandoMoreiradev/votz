/**
 * Configurações da conta do cidadão (segurança, notificações, endereço), iguais no web e no celular.
 * Os textos ficam aqui para as duas plataformas dizerem a mesma coisa, do mesmo jeito.
 */
import type { UserAccountPreferencesView } from './user';
export type AccountPreferenceToggle = {
    [K in keyof UserAccountPreferencesView]: UserAccountPreferencesView[K] extends boolean ? K : never;
}[keyof UserAccountPreferencesView];
export interface AccountPreferenceOption {
    key: AccountPreferenceToggle;
    title: string;
    hint: string;
}
export declare const NOTIFICATION_CHANNEL_OPTIONS: readonly AccountPreferenceOption[];
export declare const NOTIFICATION_EVENT_OPTIONS: readonly AccountPreferenceOption[];
export declare const CIVIC_PRIVACY_OPTIONS: readonly AccountPreferenceOption[];
export declare const NOTIFICATION_SETTINGS_COPY: {
    readonly title: "Notificações e privacidade";
    readonly loading: "Carregando preferências…";
    readonly channelsTitle: "Canais de notificação";
    readonly channelsDesc: "Escolha onde deseja receber avisos do Votz.";
    readonly eventsTitle: "Tipos de alerta e horário de silêncio";
    readonly eventsDesc: "Defina o que importa para você e evite notificações de madrugada.";
    readonly quietLabel: "Não perturbe:";
    readonly quietTitle: "Não perturbe";
    readonly quietOff: "Desligado";
    readonly quietFrom: (hour: number) => string;
    readonly quietUntil: (hour: number) => string;
    readonly civicTitle: "Privacidade cívica";
    readonly civicDesc: "Preferências padrão de exposição e contato para a sua conta cidadã.";
};
/** Fim padrão do "não perturbe" quando a pessoa liga só o início (7h da manhã). */
export declare const QUIET_HOURS_DEFAULT_END = 7;
/** O que mandar para a API ao escolher o início do "não perturbe" (null desliga). */
export declare function quietHoursPatch(start: number | null, currentEnd: number | null): Pick<UserAccountPreferencesView, 'quietHoursStart' | 'quietHoursEnd'>;
export declare const PASSWORD_MIN_LENGTH = 8;
/** Confere a senha nova antes de enviar. Devolve o problema em português simples, ou null. */
export declare function newPasswordError(newPassword: string, confirmPassword: string): string | null;
export declare const ACCOUNT_SECURITY_COPY: {
    readonly title: "Segurança da conta";
    readonly password: {
        readonly titleChange: "Alterar senha";
        readonly titleSet: "Definir senha";
        readonly descChange: "Use uma senha forte (mínimo 8 caracteres, com letras e números).";
        readonly descSet: "Sua conta entrou via Google. Você pode definir uma senha para também acessar com e-mail.";
        readonly current: "Senha atual";
        readonly next: "Nova senha";
        readonly confirm: "Confirmar nova senha";
        readonly submitChange: "Atualizar senha";
        readonly submitSet: "Definir senha";
        readonly saving: "Salvando…";
        readonly doneChange: "Senha alterada com sucesso.";
        readonly doneSet: "Senha definida com sucesso.";
        readonly failed: "Erro ao alterar senha.";
    };
    readonly mfa: {
        readonly title: "Autenticação em dois fatores";
        readonly desc: "O autenticador protege sua conta e é obrigatório para acessar perfis institucionais (político, entidade, empresa).";
        readonly on: "Ativo";
        readonly off: "Inativo";
        readonly setupTitle: "Ativar autenticador";
        readonly setupHint: "Use Google Authenticator, Authy ou qualquer app TOTP compatível.";
        readonly setupAction: "Configurar";
        readonly setupFailed: "Erro ao iniciar configuração. MFA pode já estar ativo.";
        readonly keyTitle: "Adicione a chave no app autenticador";
        readonly keyHint: "Toque em \"Abrir no autenticador\" ou copie a chave e cole no app. Depois digite o código de 6 dígitos que ele mostrar.";
        readonly openApp: "Abrir no autenticador";
        readonly copyKey: "Copiar chave";
        readonly copied: "Chave copiada.";
        readonly copyCodes: "Copiar códigos";
        readonly codeLabel: "Código de 6 dígitos";
        readonly enableAction: "Ativar MFA";
        readonly enableFailed: "Código inválido. Tente novamente.";
        readonly backupTitle: "Guarde seus códigos de backup";
        readonly backupHint: "Estes 8 códigos servem de emergência se você perder o acesso ao autenticador. Cada código pode ser usado uma única vez. Eles também foram enviados por e-mail.";
        readonly backupDone: "Entendi, já guardei";
        readonly resetTitle: "Trocar dispositivo";
        readonly resetHint: "Trocou de celular ou perdeu o app autenticador? Vincule um novo dispositivo usando seu código atual ou um código de backup.";
        readonly resetCodeHint: "Para vincular um novo dispositivo, confirme sua identidade com o código TOTP atual ou um código de backup.";
        readonly resetFailed: "Código inválido. Use TOTP ou um código de backup.";
        readonly regenTitle: "Regenerar códigos de backup";
        readonly regenHint: "Gera 8 novos códigos de emergência e invalida os anteriores. Requer o código TOTP atual.";
        readonly regenAction: "Regenerar";
        readonly regenFailed: "Código TOTP inválido.";
        readonly disableTitle: "Desativar autenticador";
        readonly disableHint: "Você não poderá mais acessar perfis institucionais sem reativar. Aceita código TOTP ou de backup.";
        readonly disableAction: "Desativar";
        readonly disableFailed: "Código inválido ou expirado.";
        readonly codeOrBackup: "000000 ou código de backup";
        readonly confirm: "Confirmar";
        readonly cancel: "Cancelar";
    };
    readonly sessions: {
        readonly title: "Sessões ativas";
        readonly desc: "Dispositivos e navegadores conectados à sua conta no momento.";
        readonly loading: "Carregando sessões…";
        readonly empty: "Nenhuma sessão ativa encontrada.";
        readonly current: "Este dispositivo (sessão atual)";
        readonly other: (familyId: string) => string;
        readonly dates: (createdAt: string, expiresAt: string) => string;
        readonly revoke: "Encerrar";
        readonly revokeOthers: "Sair de outros dispositivos";
        readonly revoking: "Encerrando…";
    };
};
export interface CepAddress {
    zipCode: string;
    street: string;
    neighborhood: string;
    city: string;
    state: string;
    latitude?: number;
    longitude?: number;
}
/** Só os dígitos do CEP, no máximo 8. */
export declare function cepDigits(value: string): string;
/** CEP com hífen (00000-000) enquanto a pessoa digita. */
export declare function maskCep(value: string): string;
/** Endereço público de consulta de CEP (BrasilAPI), o mesmo no web e no celular. */
export declare function cepLookupUrl(digits: string): string;
/** Converte a resposta da BrasilAPI no endereço que a API do Votz recebe. */
export declare function parseCepResponse(digits: string, data: unknown): CepAddress;
export declare const ADDRESS_COPY: {
    readonly phone: "Telefone";
    readonly phonePlaceholder: "(11) 99999-9999";
    readonly locationTitle: "Localização";
    readonly cep: "CEP";
    readonly cepLoading: "Buscando endereço…";
    readonly cepNotFound: "CEP não encontrado. Confira os números.";
    readonly street: "Rua";
    readonly neighborhood: "Bairro";
    readonly number: "Número";
    readonly complement: "Complemento";
    readonly cityState: (city: string, state: string) => string;
};
//# sourceMappingURL=account-settings.d.ts.map