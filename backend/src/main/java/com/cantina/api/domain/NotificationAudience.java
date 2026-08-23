package com.cantina.api.domain;

/**
 * Publico-alvo da notificacao. E o eixo central da regra de roteamento:
 * ADMIN   -> visivel apenas para usuarios com ROLE_ADMIN
 * STUDENT -> visivel apenas para o aluno destinatario (recipient), nunca para todos
 */
public enum NotificationAudience {
    ADMIN,
    STUDENT
}
