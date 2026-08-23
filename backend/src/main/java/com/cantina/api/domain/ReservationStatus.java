package com.cantina.api.domain;

/**
 * Espelha os status usados hoje no front-end (ProductContext.jsx / AdminDashboard.jsx).
 * CONFIRMED  -> reserva ativa, aguardando retirada
 * PICKED_UP  -> aluno retirou (era "completed" no front)
 * CANCELLED  -> cancelada pelo aluno antes do horario limite
 * NOT_PICKED_UP -> janela de retirada encerrada sem retirada (gera ausencia)
 */
public enum ReservationStatus {
    CONFIRMED,
    PICKED_UP,
    CANCELLED,
    NOT_PICKED_UP
}
