package com.cantina.api.service;

import com.cantina.api.config.AppProperties;
import com.cantina.api.domain.*;
import com.cantina.api.dto.AuthDtos.*;
import com.cantina.api.exception.BusinessRuleException;
import com.cantina.api.exception.ResourceNotFoundException;
import com.cantina.api.repository.PasswordResetTokenRepository;
import com.cantina.api.repository.RefreshTokenRepository;
import com.cantina.api.repository.UserRepository;
import com.cantina.api.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TokenHasher tokenHasher;
    private final MailService mailService;
    private final AppProperties properties;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordResetTokenRepository resetTokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       TokenHasher tokenHasher,
                       MailService mailService,
                       AppProperties properties) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.tokenHasher = tokenHasher;
        this.mailService = mailService;
        this.properties = properties;
    }

    // ------------------------------------------------------------- cadastro

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Ja existe uma conta com este e-mail.");
        }

        String matricula = StringUtils.hasText(request.matricula()) ? request.matricula().trim() : null;
        if (matricula != null && userRepository.existsByMatricula(matricula)) {
            throw new BusinessRuleException("Ja existe uma conta com esta matricula.");
        }

        User user = User.builder()
            .name(request.name().trim())
            .email(email)
            .matricula(matricula)
            .passwordHash(passwordEncoder.encode(request.password()))
            .role(Role.STUDENT)      // cadastro publico NUNCA cria admin
            .build();

        return issueTokens(userRepository.save(user));
    }

    // ---------------------------------------------------------------- login

    /**
     * Login unificado. O parametro expectedRole vem do endpoint chamado:
     * /auth/login exige STUDENT e /auth/admin/login exige ADMIN, entao um
     * aluno nao consegue entrar pela tela de administrador nem vice-versa.
     */
    @Transactional
    public AuthResponse login(LoginRequest request, Role expectedRole) {
        User user = userRepository.findByIdentifier(request.identifier())
            .orElseThrow(() -> new BadCredentialsException("Credenciais invalidas."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Credenciais invalidas.");
        }

        if (!user.isEnabled()) {
            throw new BusinessRuleException("Conta desativada. Procure a cantina.");
        }

        if (user.getRole() != expectedRole) {
            // Mensagem generica: nao confirmamos a existencia de uma conta admin.
            throw new BadCredentialsException("Credenciais invalidas.");
        }

        return issueTokens(user);
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken) {
        RefreshToken stored = refreshTokenRepository.findByTokenHash(tokenHasher.hash(rawRefreshToken))
            .orElseThrow(() -> new BadCredentialsException("Refresh token invalido."));

        if (!stored.isUsable()) {
            throw new BadCredentialsException("Sessao expirada. Faca login novamente.");
        }

        // Rotacao: o token usado e revogado e um novo par e emitido.
        stored.setRevokedAt(Instant.now());
        refreshTokenRepository.save(stored);

        return issueTokens(stored.getUser());
    }

    @Transactional
    public void logout(Long userId) {
        refreshTokenRepository.revokeAllForUser(userId, Instant.now());
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefresh = tokenHasher.generateRawToken();

        refreshTokenRepository.save(RefreshToken.builder()
            .user(user)
            .tokenHash(tokenHasher.hash(rawRefresh))
            .expiresAt(Instant.now().plus(properties.jwt().refreshTokenDays(), ChronoUnit.DAYS))
            .build());

        return AuthResponse.of(accessToken, rawRefresh, jwtService.accessTokenExpiresInSeconds(), user);
    }

    // ------------------------------------------------------------ recuperacao

    /**
     * Responde SEMPRE com sucesso, exista o e-mail ou nao. O front atual
     * mostra "Nao encontramos uma conta com esse e-mail", o que permite
     * descobrir quais e-mails estao cadastrados. Corrigido aqui.
     */
    @Transactional
    public void requestPasswordReset(String email) {
        userRepository.findByEmailIgnoreCase(email.trim()).ifPresent(user -> {
            resetTokenRepository.invalidateAllForUser(user.getId(), Instant.now());

            String rawToken = tokenHasher.generateRawToken();
            resetTokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .tokenHash(tokenHasher.hash(rawToken))
                .expiresAt(Instant.now().plus(properties.mail().resetTokenMinutes(), ChronoUnit.MINUTES))
                .build());

            mailService.sendPasswordReset(user.getEmail(), user.getName(), rawToken);
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        PasswordResetToken token = resetTokenRepository.findByTokenHash(tokenHasher.hash(rawToken))
            .orElseThrow(() -> new BusinessRuleException("Link invalido ou ja utilizado."));

        if (!token.isUsable()) {
            throw new BusinessRuleException("Link expirado. Solicite a recuperacao novamente.");
        }

        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        token.setUsedAt(Instant.now());
        resetTokenRepository.save(token);

        // Trocou a senha -> derruba todas as sessoes ativas.
        refreshTokenRepository.revokeAllForUser(user.getId(), Instant.now());
        log.info("Senha redefinida para o usuario id={}", user.getId());
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("Senha atual incorreta.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.revokeAllForUser(user.getId(), Instant.now());
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));

        if (StringUtils.hasText(request.name())) {
            user.setName(request.name().trim());
        }
        if (request.profilePicture() != null) {
            user.setProfilePicture(request.profilePicture());
        }
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public UserResponse currentUser(Long userId) {
        return userRepository.findById(userId)
            .map(UserResponse::from)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));
    }
}
