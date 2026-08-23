package com.cantina.api.config;

import com.cantina.api.domain.Product;
import com.cantina.api.domain.Role;
import com.cantina.api.domain.User;
import com.cantina.api.repository.ProductRepository;
import com.cantina.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalTime;
import java.util.Base64;
import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Seed idempotente executado no boot.
 *
 * O administrador NAO tem tela de auto-cadastro (a pagina AdminSetup.jsx do
 * front atual permite que qualquer visitante crie um admin -- e um furo grave
 * e ela deve ser removida na etapa 3). Contas administrativas nascem aqui.
 */
@Component
public class DataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public DataSeeder(UserRepository userRepository,
                      ProductRepository productRepository,
                      PasswordEncoder passwordEncoder,
                      AppProperties properties) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedAdmin();
        seedProducts();
    }

    private void seedAdmin() {
        var config = properties.seed().admin();
        if (!config.enabled()) return;

        String email = config.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            log.info("Seed: administrador ja existe ({}). Nada a fazer.", email);
            return;
        }

        String password = StringUtils.hasText(config.password())
            ? config.password()
            : generateRandomPassword();

        userRepository.save(User.builder()
            .name(config.name())
            .email(email)
            .matricula(StringUtils.hasText(config.matricula()) ? config.matricula().trim() : null)
            .passwordHash(passwordEncoder.encode(password))
            .role(Role.ADMIN)
            .build());

        if (StringUtils.hasText(config.password())) {
            log.info("Seed: administrador criado -> {}", email);
        } else {
            log.warn("""

                ==========================================================
                 ADMINISTRADOR CRIADO NO PRIMEIRO BOOT
                 login...: {}
                 senha...: {}
                 TROQUE ESTA SENHA NO PRIMEIRO ACESSO.
                 Esta mensagem NAO sera exibida novamente.
                ==========================================================
                """, email, password);
        }
    }

    /** Popula o cardapio inicial apenas se a tabela estiver vazia. */
    private void seedProducts() {
        if (productRepository.count() > 0) return;

        productRepository.save(product("Pastel de Palmito",
            "Massa crocante e dourada, recheada com palmito cremoso e temperos especiais.",
            "Massa crocante tradicional frita, recheio cremoso de palmito com azeitonas e temperos da casa.",
            new BigDecimal("9.50"), "Salgados", 15, LocalTime.of(11, 0),
            Set.of("CONTEM GLUTEN", "SEM LACTOSE")));

        productRepository.save(product("Coxinha de Frango",
            "Frango desfiado bem temperado, empanado e frito na hora.",
            "Massa de batata empanada, recheio farto de frango desfiado com um toque de requeijao.",
            new BigDecimal("8.00"), "Salgados", 20, LocalTime.of(11, 30),
            Set.of("CONTEM GLUTEN")));

        productRepository.save(product("Sanduiche Natural",
            "Pao leve com recheio fresco, folhas e ingredientes selecionados.",
            "Pao de forma artesanal sem gluten, pate de frango com maionese light, cenoura ralada e alface.",
            new BigDecimal("12.00"), "Lanches", 18, LocalTime.of(10, 30),
            Set.of("SEM GLUTEN", "SEM LACTOSE")));

        productRepository.save(product("Salada de Frutas",
            "Frutas frescas cortadas no dia, servidas em porcao individual.",
            "Mix de frutas frescas (morango, maca, banana, mamao) com suco de laranja natural sem acucar.",
            new BigDecimal("6.00"), "Doces", 14, LocalTime.of(14, 0),
            Set.of("SEM GLUTEN", "SEM LACTOSE", "SEM ACUCAR")));

        log.info("Seed: cardapio inicial criado com 4 produtos.");
    }

    private Product product(String name, String description, String ingredients, BigDecimal price,
                            String category, int quantity, LocalTime availableAt, Set<String> tags) {
        return Product.builder()
            .name(name)
            .description(description)
            .ingredients(ingredients)
            .price(price)
            .category(category)
            .quantity(quantity)
            .availableAt(availableAt)
            .dietaryTags(new LinkedHashSet<>(tags))
            .build();
    }

    private String generateRandomPassword() {
        byte[] bytes = new byte[12];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
