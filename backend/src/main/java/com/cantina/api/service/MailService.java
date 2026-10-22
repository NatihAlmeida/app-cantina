package com.cantina.api.service;

import com.cantina.api.config.AppProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender mailSender;
    private final AppProperties properties;

    public MailService(JavaMailSender mailSender, AppProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    /**
     * Envio assincrono: a resposta HTTP de "esqueci minha senha" nao espera o SMTP.
     * Se MAIL_ENABLED=false (ambiente local), o link e apenas logado.
     */
    @Async("mailExecutor")
    public void sendPasswordReset(String to, String name, String rawToken) {
        String link = properties.mail().resetPasswordUrl()
            + "?token=" + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);

        if (!properties.mail().enabled()) {
            log.warn("[MAIL DESABILITADO] Link de recuperacao para {}: {}", to, link);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(properties.mail().from(), properties.mail().fromName());
            helper.setTo(to);
            helper.setSubject("Recuperacao de senha - Cantina do Nenem");
            helper.setText(buildHtml(name, link, properties.mail().resetTokenMinutes()), true);
            mailSender.send(message);
            log.info("E-mail de recuperacao enviado para {}", mask(to));
        } catch (MailAuthenticationException ex) {
            // A requisicao continua 202 para nao revelar se o e-mail existe.
            log.error("SMTP ERRO: autenticacao recusada ao enviar recuperacao para {}. Confira SMTP_USERNAME e a senha de app.", mask(to));
            log.debug("Detalhes da autenticacao SMTP", ex);
        } catch (MailException | MessagingException | UnsupportedEncodingException ex) {
            log.error("SMTP ERRO: falha ao enviar recuperacao para {}: {}", mask(to), conciseMessage(ex));
            log.debug("Detalhes do envio SMTP", ex);
        }
    }

    private String buildHtml(String name, String link, long minutes) {
        return """
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1f2937">
              <h2 style="color:#087765;margin:0 0 16px">Cantina do Ne&#769;nem</h2>
              <p>Ola&#769;, <strong>%s</strong>.</p>
              <p>Recebemos um pedido de redefinic&#807;a&#771;o de senha para a sua conta.</p>
              <p style="margin:28px 0">
                <a href="%s" style="background:#087765;color:#fff;padding:14px 24px;border-radius:12px;
                   text-decoration:none;font-weight:bold;display:inline-block">Redefinir minha senha</a>
              </p>
              <p style="font-size:13px;color:#6b7280">
                Este link expira em %d minutos e so&#769; pode ser usado uma vez.<br>
                Se voce&#770; na&#771;o pediu a redefinic&#807;a&#771;o, ignore este e-mail: nada sera&#769; alterado.
              </p>
            </div>
            """.formatted(name, link, minutes);
    }

    private String conciseMessage(Throwable error) {
        Throwable current = error;
        String last = error.getMessage();
        while (current.getCause() != null) {
            current = current.getCause();
            if (current.getMessage() != null && !current.getMessage().isBlank()) {
                last = current.getMessage();
            }
        }
        return last == null || last.isBlank() ? "erro de transporte SMTP" : last.replaceAll("[\r\n]+", " ");
    }

    private String mask(String email) {
        int at = email.indexOf('@');
        return at <= 1 ? "***" : email.charAt(0) + "***" + email.substring(at);
    }
}
