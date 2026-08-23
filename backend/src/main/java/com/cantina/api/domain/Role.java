package com.cantina.api.domain;

/**
 * Papeis da aplicacao. O prefixo ROLE_ e adicionado na conversao para
 * GrantedAuthority (ver AppUserDetails), mantendo o enum limpo no banco.
 */
public enum Role {
    STUDENT,
    ADMIN;

    public String authority() {
        return "ROLE_" + name();
    }
}
