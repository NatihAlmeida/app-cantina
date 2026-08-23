package com.cantina.api.domain;

/**
 * Tipos de notificacao.
 *
 * REGRA DE NEGOCIO: apenas CRITICAL pode ter audience = STUDENT.
 * Qualquer outro tipo direcionado a aluno e rejeitado em tempo de execucao
 * (ver NotificationService e Notification#validateRouting).
 */
public enum NotificationType {
    /** Evento operacional gerado por acao do aluno -> sempre vai para o admin. */
    RESERVATION,
    /** Aviso operacional para o admin (ausencia, estoque, etc). */
    OPERATIONAL,
    /** Confirmacao/sucesso de acao administrativa -> somente admin. */
    SUCCESS,
    /** Alerta critico. Unico tipo que o admin pode enviar ao aluno. */
    CRITICAL;

    public boolean allowedForStudents() {
        return this == CRITICAL;
    }
}
