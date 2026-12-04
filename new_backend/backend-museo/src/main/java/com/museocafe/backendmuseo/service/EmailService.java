package com.museocafe.backendmuseo.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    @Value("${BREVO_API_KEY:}")
    private String brevoApiKey;

    @Value("${BREVO_SENDER_EMAIL:}")
    private String remitente;

    private final RestTemplate restTemplate = new RestTemplate();

    public boolean enviarCodigoRecuperacion(String destinatario, String nombreUsuario, String codigo) {
        String nombre = (nombreUsuario != null && !nombreUsuario.isBlank()) ? nombreUsuario : "Socio";

        System.out.println("====================================================");
        System.out.println("📧 [RECUPERACIÓN DE CONTRASEÑA]");
        System.out.println("Destinatario: " + destinatario);
        System.out.println("Usuario: " + nombre);
        System.out.println("Código de 6 dígitos: " + codigo);
        System.out.println("====================================================");

        if (brevoApiKey == null || brevoApiKey.isBlank() || remitente == null || remitente.isBlank()) {
            System.out.println("⚠️ Variables de Brevo no configuradas. Usando modo consola.");
            return false;
        }

        try {
            String url = "https://api.brevo.com/v3/smtp/email";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("api-key", brevoApiKey);

            String contenidoTexto = "Hola " + nombre + ",\n\n"
                    + "Has solicitado restablecer tu contraseña en Café Ayacuchano & Cactus Museum.\n\n"
                    + "Tu código de verificación de 6 dígitos es:\n\n"
                    + "    " + codigo + "\n\n"
                    + "Este código expira en 15 minutos.\n"
                    + "Si no solicitaste este cambio, puedes ignorar este mensaje con tranquilidad.\n\n"
                    + "Atentamente,\n"
                    + "Equipo de Café Ayacuchano & Cactus Museum";

            Map<String, Object> body = Map.of(
                    "sender", Map.of("name", "Café Ayacuchano & Cactus Museum", "email", remitente),
                    "to", List.of(Map.of("email", destinatario, "name", nombre)),
                    "subject", "Código de Recuperación - Café Ayacuchano & Cactus Museum",
                    "textContent", contenidoTexto
            );

            var request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            System.out.println("❌ Error enviando correo con Brevo: " + e.getMessage());
            return false;
        }
    }
}