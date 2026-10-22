package com.cantina.api;

import com.cantina.api.domain.Product;
import com.cantina.api.domain.ProductStatus;
import com.cantina.api.domain.Reservation;
import com.cantina.api.domain.ReservationStatus;
import com.cantina.api.domain.Role;
import com.cantina.api.domain.User;
import com.cantina.api.dto.AuthDtos.RegisterRequest;
import com.cantina.api.dto.ProductDtos.ProductRequest;
import com.cantina.api.exception.BusinessRuleException;
import com.cantina.api.repository.PasswordResetTokenRepository;
import com.cantina.api.repository.ProductRepository;
import com.cantina.api.repository.ReservationRepository;
import com.cantina.api.repository.UserRepository;
import com.cantina.api.service.AuthService;
import com.cantina.api.service.DashboardService;
import com.cantina.api.service.MailService;
import com.cantina.api.service.ProductService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import org.mockito.ArgumentCaptor;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PersistencePasswordResetAndReportIntegrationTest {

    @Autowired AuthService authService;
    @Autowired ProductService productService;
    @Autowired DashboardService dashboardService;
    @Autowired UserRepository userRepository;
    @Autowired ProductRepository productRepository;
    @Autowired ReservationRepository reservationRepository;
    @Autowired PasswordResetTokenRepository resetTokenRepository;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired EntityManager entityManager;

    @MockBean MailService mailService;

    @Test
    void cadastroEProdutoSaoPersistidosERecarregadosDoBanco() {
        authService.register(new RegisterRequest(
            "Natasha Teste", "natasha.teste@example.com", "20260001", "Senha123"));

        var createdProduct = productService.create(new ProductRequest(
            "Coxinha Teste",
            "Produto persistido",
            "Frango, massa",
            new BigDecimal("8.50"),
            "Salgados",
            null,
            ProductStatus.ACTIVE,
            15,
            LocalTime.of(18, 30),
            Set.of("CONTEM GLUTEN")));

        entityManager.flush();
        entityManager.clear();

        User reloadedUser = userRepository.findByEmailIgnoreCase("natasha.teste@example.com").orElseThrow();
        Product reloadedProduct = productRepository.findById(createdProduct.id()).orElseThrow();

        assertThat(reloadedUser.getName()).isEqualTo("Natasha Teste");
        assertThat(reloadedUser.getMatricula()).isEqualTo("20260001");
        assertThat(reloadedProduct.getName()).isEqualTo("Coxinha Teste");
        assertThat(reloadedProduct.getQuantity()).isEqualTo(15);
        assertThat(reloadedProduct.getPrice()).isEqualByComparingTo("8.50");
    }

    @Test
    void recuperacaoCriaTokenPersistidoEPermiteTrocarSenhaUmaUnicaVez() {
        User user = userRepository.save(User.builder()
            .name("Aluno Teste")
            .email("aluno.reset@example.com")
            .matricula("20260002")
            .passwordHash(passwordEncoder.encode("SenhaAntiga123"))
            .role(Role.STUDENT)
            .build());

        authService.requestPasswordReset(user.getEmail());

        ArgumentCaptor<String> tokenCaptor = ArgumentCaptor.forClass(String.class);
        verify(mailService).sendPasswordReset(eq(user.getEmail()), eq(user.getName()), tokenCaptor.capture());
        String rawToken = tokenCaptor.getValue();

        assertThat(rawToken).isNotBlank();
        assertThat(resetTokenRepository.count()).isEqualTo(1);

        authService.resetPassword(rawToken, "SenhaNova123");
        entityManager.flush();
        entityManager.clear();

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertThat(passwordEncoder.matches("SenhaNova123", reloaded.getPasswordHash())).isTrue();

        assertThatThrownBy(() -> authService.resetPassword(rawToken, "OutraSenha123"))
            .isInstanceOf(BusinessRuleException.class);

        verifyNoMoreInteractions(mailService);
    }

    @Test
    void relatorioContaSomenteReservasRetiradas() {
        User student = userRepository.save(User.builder()
            .name("Aluno Venda")
            .email("venda@example.com")
            .matricula("20260003")
            .passwordHash(passwordEncoder.encode("Senha123"))
            .role(Role.STUDENT)
            .build());

        Product product = productRepository.save(Product.builder()
            .name("Pastel")
            .description("Pastel teste")
            .price(new BigDecimal("10.00"))
            .category("Salgados")
            .status(ProductStatus.ACTIVE)
            .quantity(20)
            .build());

        reservationRepository.save(Reservation.builder()
            .student(student)
            .product(product)
            .productName(product.getName())
            .quantity(2)
            .unitPrice(new BigDecimal("10.00"))
            .totalPrice(new BigDecimal("20.00"))
            .pickupDate(LocalDate.now())
            .pickupTime(LocalTime.of(19, 0))
            .status(ReservationStatus.PICKED_UP)
            .build());

        reservationRepository.save(Reservation.builder()
            .student(student)
            .product(product)
            .productName(product.getName())
            .quantity(3)
            .unitPrice(new BigDecimal("10.00"))
            .totalPrice(new BigDecimal("30.00"))
            .pickupDate(LocalDate.now())
            .pickupTime(LocalTime.of(19, 30))
            .status(ReservationStatus.CONFIRMED)
            .build());

        entityManager.flush();
        entityManager.clear();

        var report = dashboardService.salesByProduct();
        assertThat(report).hasSize(1);
        assertThat(report.get(0).productName()).isEqualTo("Pastel");
        assertThat(report.get(0).quantitySold()).isEqualTo(2);
        assertThat(report.get(0).revenue()).isEqualByComparingTo("20.00");
    }
}
