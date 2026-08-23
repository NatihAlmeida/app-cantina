package com.cantina.api.repository;

import com.cantina.api.domain.Role;
import com.cantina.api.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByMatricula(String matricula);

    /** Login aceita e-mail OU matricula no mesmo campo do formulario. */
    default Optional<User> findByIdentifier(String identifier) {
        String value = identifier == null ? "" : identifier.trim();
        return value.contains("@") ? findByEmailIgnoreCase(value) : findByMatricula(value);
    }

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByMatricula(String matricula);

    List<User> findAllByRoleOrderByNameAsc(Role role);

    long countByRoleAndBlockedTrue(Role role);

    long countByRole(Role role);
}
