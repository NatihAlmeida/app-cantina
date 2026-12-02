package com.cantina.api.config;

import jakarta.mail.MessagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Diagnostico opcional de SMTP para ambiente local.
 * Nunca registra senha ou segredo no log e nao impede o backend de iniciar.
 */
@Component
public class MailStartupDiagnostic implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MailStartupDiagnostic.class);

    private final JavaMailSenderImpl mailSender;
    private final AppProperties properties;

    @org.springframework.beans.factory.annotation.Value("${MAIL_API_URL:}")
    private String mailApiUrl;

    @org.springframework.beans.factory.annotation.Value("${MAIL_API_SECRET:}")
    private String mailApiSecret;

    private final String username;
    private final String password;

    public MailStartupDiagnostic(JavaMailSenderImpl mailSender,
                                 AppProperties properties,
                                 @Value("${spring.mail.username:}") String username,
                                 @Value("${spring.mail.password:}") String password) {
        this.mailSender = mailSender;
        this.properties = properties;
        this.username = username;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!properties.mail().enabled()) {
            log.info("E-mail desabilitado (MAIL_ENABLED=false). Recuperacao gera token, mas nao envia mensagem.");
            return;
        }

        if (!mailApiUrl.isBlank() || !mailApiSecret.isBlank()) {
            if (mailApiUrl.isBlank() || mailApiSecret.isBlank()) {
                log.error("MAIL API: configuracao incompleta.");
            } else {
                log.info("MAIL API: Google Apps Script configurado.");
            }
            return;
        }

        if (!StringUtils.hasText(username) || !StringUtils.hasText(password)) {
            log.error("SMTP ERRO: MAIL_ENABLED=true, mas SMTP_USERNAME/SMTP_PASSWORD nao estao preenchidos.");
            return;
        }
        if (!StringUtils.hasText(properties.mail().from())) {
            log.error("SMTP ERRO: MAIL_FROM nao esta preenchido.");
            return;
        }

        log.info("SMTP configurado para {} como remetente {}.", mask(username), mask(properties.mail().from()));

        if (!properties.mail().testConnectionOnStartup()) {
            log.info("Teste de conexao SMTP no inicio desabilitado. Use MAIL_TEST_CONNECTION_ON_STARTUP=true para validar a autenticacao.");
            return;
        }

        try {
            mailSender.testConnection();
            log.info("SMTP OK: autenticacao e conexao com o servidor de e-mail foram validadas.");
        } catch (MessagingException ex) {
            log.error("SMTP ERRO: nao foi possivel autenticar/conectar. {}", conciseMessage(ex));
            log.debug("Detalhes tecnicos do erro SMTP", ex);
        }
    }

    private String mask(String email) {
        int at = email == null ? -1 : email.indexOf('@');
        return at <= 1 ? "***" : email.charAt(0) + "***" + email.substring(at);
    }

    private String conciseMessage(Throwable error) {
        Throwable current = error;
        String last = error.getMessage();
        while (current.getCause() != null) {
            current = current.getCause();
            if (StringUtils.hasText(current.getMessage())) {
                last = current.getMessage();
            }
        }
        if (!StringUtils.hasText(last)) {
            return "Confira SMTP_HOST, SMTP_PORT, usuario e senha de app.";
        }
        return last.replaceAll("[\\r\\n]+", " ");
    }
}
