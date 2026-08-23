package com.cantina.api.service;

import com.cantina.api.domain.Role;
import com.cantina.api.domain.User;
import com.cantina.api.dto.AuthDtos.UserResponse;
import com.cantina.api.exception.BusinessRuleException;
import com.cantina.api.exception.ResourceNotFoundException;
import com.cantina.api.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Gestao de alunos pelo administrador. */
@Service
public class StudentAdminService {

    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public StudentAdminService(UserRepository userRepository, NotificationService notificationService) {
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> listStudents() {
        return userRepository.findAllByRoleOrderByNameAsc(Role.STUDENT).stream()
            .map(UserResponse::from)
            .toList();
    }

    /**
     * Desbloqueio: zera as faltas e avisa o aluno.
     * Este aviso e CRITICAL de proposito -- ele altera o que o aluno pode fazer
     * no sistema, entao se encaixa na regra "somente o essencial chega ao aluno".
     */
    @Transactional
    public UserResponse unblock(Long studentId, Long adminId) {
        User student = getStudent(studentId);

        if (!student.isBlocked()) {
            throw new BusinessRuleException("Este aluno nao esta bloqueado.");
        }

        student.setBlocked(false);
        student.setAbsences(0);
        userRepository.save(student);

        notificationService.sendCriticalAlertToStudent(
            student.getId(),
            "Seu acesso para novas reservas foi restaurado.",
            adminId);

        return UserResponse.from(student);
    }

    @Transactional
    public UserResponse block(Long studentId, Long adminId, String reason) {
        User student = getStudent(studentId);
        student.setBlocked(true);
        userRepository.save(student);

        notificationService.sendCriticalAlertToStudent(
            student.getId(),
            reason == null || reason.isBlank()
                ? "Sua conta foi bloqueada para novas reservas. Procure a cantina."
                : reason,
            adminId);

        return UserResponse.from(student);
    }

    private User getStudent(Long studentId) {
        User student = userRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Aluno", studentId));
        if (student.getRole() != Role.STUDENT) {
            throw new BusinessRuleException("O usuario informado nao e um aluno.");
        }
        return student;
    }
}
