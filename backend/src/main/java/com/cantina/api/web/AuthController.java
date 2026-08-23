package com.cantina.api.web;

import com.cantina.api.domain.Role;
import com.cantina.api.dto.AuthDtos.*;
import com.cantina.api.security.AppUserDetails;
import com.cantina.api.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** POST /api/v1/auth/register - cadastro publico de aluno (nunca cria admin). */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    /** POST /api/v1/auth/login - tela principal (aluno). */
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request, Role.STUDENT);
    }

    /**
     * POST /api/v1/auth/admin/login - modal "Entrar como Administrador".
     * Endpoint separado para que um aluno nunca seja autenticado na area admin,
     * mesmo que o front seja adulterado.
     */
    @PostMapping("/admin/login")
    public AuthResponse adminLogin(@Valid @RequestBody LoginRequest request) {
        return authService.login(request, Role.ADMIN);
    }

    /** POST /api/v1/auth/refresh - rotaciona o par de tokens. */
    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    /** POST /api/v1/auth/logout - revoga os refresh tokens do usuario. */
    @PostMapping("/logout")
    public MessageResponse logout(@AuthenticationPrincipal AppUserDetails principal) {
        authService.logout(principal.getId());
        return new MessageResponse("Sessao encerrada.");
    }

    /**
     * POST /api/v1/auth/password/forgot
     * Resposta sempre 202 e sempre a mesma mensagem, exista o e-mail ou nao.
     */
    @PostMapping("/password/forgot")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MessageResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.requestPasswordReset(request.email());
        return new MessageResponse(
            "Se houver uma conta com este e-mail, enviaremos as instrucoes de recuperacao.");
    }

    /** POST /api/v1/auth/password/reset - confirma a nova senha com o token do e-mail. */
    @PostMapping("/password/reset")
    public MessageResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request.token(), request.password());
        return new MessageResponse("Senha redefinida com sucesso. Faca login novamente.");
    }

    /** GET /api/v1/auth/me - reidrata o usuario logado no boot do front. */
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AppUserDetails principal) {
        return authService.currentUser(principal.getId());
    }

    /** PUT /api/v1/auth/me - atualiza nome e foto de perfil. */
    @PutMapping("/me")
    public UserResponse updateProfile(@AuthenticationPrincipal AppUserDetails principal,
                                      @Valid @RequestBody UpdateProfileRequest request) {
        return authService.updateProfile(principal.getId(), request);
    }

    /** PUT /api/v1/auth/me/password - troca de senha autenticada. */
    @PutMapping("/me/password")
    public MessageResponse changePassword(@AuthenticationPrincipal AppUserDetails principal,
                                          @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(principal.getId(), request);
        return new MessageResponse("Senha alterada com sucesso.");
    }
}
