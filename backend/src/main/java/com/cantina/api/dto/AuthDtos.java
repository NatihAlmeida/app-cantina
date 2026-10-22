package com.cantina.api.dto;

import com.cantina.api.domain.Role;
import com.cantina.api.domain.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    /** Login unificado: "identifier" aceita e-mail OU matricula. */
    public record LoginRequest(
        @NotBlank(message = "Informe seu e-mail ou matricula")
        String identifier,

        @NotBlank(message = "Informe sua senha")
        String password
    ) {}

    public record RegisterRequest(
        @NotBlank(message = "Informe seu nome")
        @Size(min = 3, max = 120, message = "O nome deve ter entre 3 e 120 caracteres")
        String name,

        @NotBlank(message = "Informe seu e-mail")
        @Email(message = "E-mail invalido")
        @Size(max = 180)
        String email,

        @NotBlank(message = "Informe sua matricula")
        @Size(max = 30, message = "Matricula muito longa")
        String matricula,

        @NotBlank(message = "Informe uma senha")
        @Size(min = 6, max = 72, message = "A senha deve ter no minimo 6 caracteres")
        String password
    ) {}

    public record RefreshRequest(
        @NotBlank String refreshToken
    ) {}

    public record ForgotPasswordRequest(
        @NotBlank @Email(message = "E-mail invalido") String email
    ) {}

    public record ResetPasswordRequest(
        @NotBlank String token,
        @NotBlank @Size(min = 6, max = 72, message = "A senha deve ter no minimo 6 caracteres") String password
    ) {}

    public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @NotBlank @Size(min = 6, max = 72, message = "A senha deve ter no minimo 6 caracteres") String newPassword
    ) {}

    public record UpdateProfileRequest(
        @Size(min = 3, max = 120) String name,
        String profilePicture
    ) {}

    public record UserResponse(
        Long id,
        String name,
        String email,
        String matricula,
        Role role,
        String profilePicture,
        int absences,
        boolean blocked
    ) {
        public static UserResponse from(User user) {
            return new UserResponse(
                user.getId(), user.getName(), user.getEmail(), user.getMatricula(),
                user.getRole(), user.getProfilePicture(), user.getAbsences(), user.isBlocked());
        }
    }

    public record AuthResponse(
        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresIn,
        UserResponse user
    ) {
        public static AuthResponse of(String accessToken, String refreshToken, long expiresIn, User user) {
            return new AuthResponse(accessToken, refreshToken, "Bearer", expiresIn, UserResponse.from(user));
        }
    }

    public record MessageResponse(String message) {}
}
