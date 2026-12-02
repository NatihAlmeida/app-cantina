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

    @org.springframework.beans.factory.annotation.Value("${MAIL_API_URL:}")
    private String mailApiUrl;

    @org.springframework.beans.factory.annotation.Value("${MAIL_API_SECRET:}")
    private String mailApiSecret;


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
            log.warn("Envio de e-mail desabilitado.");
            return;
        }

        if (!mailApiUrl.isBlank() || !mailApiSecret.isBlank()) {
            sendViaAppsScript(to, link);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(properties.mail().from(), properties.mail().fromName());
            helper.setTo(to);
            helper.setSubject("Redefinição de senha - Cantina do Neném");
            helper.setText(
                buildPlainText(name, link, properties.mail().resetTokenMinutes()),
                buildHtml(name, link, properties.mail().resetTokenMinutes())
            );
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

    private void sendViaAppsScript(String to, String link) {
        try {
            if (mailApiUrl.isBlank() || mailApiSecret.isBlank()) {
                log.error("MAIL API: configuracao incompleta.");
                return;
            }

            var uri = java.net.URI.create(mailApiUrl);

            if (!"https".equals(uri.getScheme())
                || !"script.google.com".equals(uri.getHost())
                || !uri.getPath().endsWith("/exec")) {
                log.error("MAIL API: URL invalida.");
                return;
            }

            var mapper = new com.fasterxml.jackson.databind.ObjectMapper();

            String json = mapper.writeValueAsString(java.util.Map.of(
                "secret", mailApiSecret,
                "email", to,
                "resetUrl", link
            ));

            var client = java.net.http.HttpClient.newBuilder()
                .connectTimeout(java.time.Duration.ofSeconds(15))
                .followRedirects(java.net.http.HttpClient.Redirect.NORMAL)
                .build();

            var request = java.net.http.HttpRequest.newBuilder(uri)
                .timeout(java.time.Duration.ofSeconds(60))
                .header("Content-Type", "application/json")
                .POST(java.net.http.HttpRequest.BodyPublishers.ofString(json))
                .build();

            var response = client.send(request,
                java.net.http.HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200
                && mapper.readTree(response.body()).path("success").asBoolean(false)) {
                log.info("MAIL API OK: e-mail enviado para {}", mask(to));
            } else {
                log.error("MAIL API ERRO: envio nao confirmado.");
            }

        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("MAIL API: envio interrompido.");
        } catch (Exception ex) {
            log.error("MAIL API: falha no envio ({})",
                ex.getClass().getSimpleName());
        }
    }

    private String buildHtml(String name, String link, long minutes) {
        String safeName = escapeHtml(name == null || name.isBlank() ? "" : name);
        String safeLink = escapeHtml(link);
        return """
            <!doctype html>
            <html lang="pt-BR">
              <body style="margin:0;padding:0;background:#fff7ed;font-family:Arial,Helvetica,sans-serif;color:#292524">
                <div style="display:none;max-height:0;overflow:hidden;opacity:0">Redefina sua senha da Cantina do Neném com segurança.</div>
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:#fff7ed;padding:32px 12px">
                  <tr><td align="center">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #fed7aa;border-radius:18px;overflow:hidden">
                      <tr><td style="background:#ea580c;padding:26px 30px;color:#ffffff">
                        <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;font-weight:bold;color:#ffedd5">Cantina do Neném</p>
                        <h1 style="margin:0;font-size:24px;line-height:1.3;color:#ffffff">Redefinição de senha</h1>
                      </td></tr>
                      <tr><td style="padding:30px">
                        <p style="margin:0 0 16px;font-size:16px;line-height:1.6">Olá%s%s,</p>
                        <p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#57534e">Recebemos uma solicitação para criar uma nova senha para sua conta. Clique no botão abaixo para continuar.</p>
                        <p style="margin:28px 0;text-align:center">
                          <a href="%s" style="display:inline-block;background:#ea580c;color:#ffffff;padding:15px 25px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:15px">Redefinir minha senha</a>
                        </p>
                        <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#78716c">Se o botão não funcionar, copie e cole este endereço no navegador:</p>
                        <p style="margin:0 0 24px;overflow-wrap:anywhere;font-size:12px;line-height:1.6"><a href="%s" style="color:#c2410c">%s</a></p>
                        <div style="border-top:1px solid #fed7aa;padding-top:18px">
                          <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#78716c">Este link expira em %d minutos e só pode ser usado uma vez.</p>
                          <p style="margin:0;font-size:13px;line-height:1.6;color:#78716c">Se você não solicitou a redefinição, ignore este e-mail. Sua senha atual continuará a mesma.</p>
                        </div>
                      </td></tr>
                    </table>
                    <p style="margin:18px 0 0;font-size:11px;color:#a8a29e">Mensagem automática da Cantina do Neném. Não responda a este e-mail.</p>
                  </td></tr>
                </table>
              </body>
            </html>
            """.formatted(
                safeName.isBlank() ? "" : " ",
                safeName,
                safeLink,
                safeLink,
                safeLink,
                minutes
            );
    }

    private String buildPlainText(String name, String link, long minutes) {
        String greeting = name == null || name.isBlank() ? "Olá!" : "Olá " + name + ",";
        return greeting + "\n\nRecebemos uma solicitação para redefinir a senha da sua conta na Cantina do Neném.\n\n"
            + "Para criar uma nova senha, acesse: " + link + "\n\n"
            + "Este link expira em " + minutes + " minutos e só pode ser usado uma vez.\n"
            + "Se você não solicitou a redefinição, ignore este e-mail.";
    }

    private String escapeHtml(String value) {
        return value.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
            .replace("'", "&#39;");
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
