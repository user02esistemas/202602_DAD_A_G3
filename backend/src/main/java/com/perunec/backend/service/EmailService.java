package com.perunec.backend.service;

import com.perunec.backend.dto.SaleResponseDto;
import com.perunec.backend.dto.SaleItemResponseDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    @Value("${brevo.api-key:}")
    private String apiKey;

    @Value("${brevo.sender.email:sandovalpuyend@gmail.com}")
    private String senderEmail;

    @Value("${brevo.sender.name:Sistema PeruNec}")
    private String senderName;

    public void sendReceiptEmail(SaleResponseDto sale, String toEmail) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new RuntimeException("Error: La clave API de Brevo (brevo.api-key) no está configurada en application.properties. Por favor, coloca tu clave API.");
        }

        try {
            HttpClient client = HttpClient.newHttpClient();
            
            String htmlContent = buildHtmlReceipt(sale);
            String escapedHtml = htmlContent
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
                
            String subject = buildSubject(sale);
            String clientName = sale.getClientName() != null ? sale.getClientName() : "PÚBLICO GENERAL";
            
            String jsonBody = String.format("""
                {
                  "sender": {
                    "name": "%s",
                    "email": "%s"
                  },
                  "to": [
                    {
                      "email": "%s",
                      "name": "%s"
                    }
                  ],
                  "subject": "%s",
                  "htmlContent": "%s"
                }
                """, 
                senderName.replace("\"", "\\\""),
                senderEmail.replace("\"", "\\\""),
                toEmail.replace("\"", "\\\""),
                clientName.replace("\"", "\\\""),
                subject.replace("\"", "\\\""),
                escapedHtml
            );

            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
                .header("accept", "application/json")
                .header("api-key", apiKey)
                .header("content-type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 300) {
                log.error("Error al enviar correo por Brevo API. Status: {}, Body: {}", response.statusCode(), response.body());
                throw new RuntimeException("Respuesta de Brevo API no exitosa: " + response.body());
            } else {
                log.info("Correo enviado exitosamente usando Brevo API a {}. Response: {}", toEmail, response.body());
            }
        } catch (Exception e) {
            log.error("Error al enviar correo de venta a {}: {}", toEmail, e.getMessage(), e);
            throw new RuntimeException("Error al enviar el comprobante por correo: " + e.getMessage(), e);
        }
    }

    private String buildSubject(SaleResponseDto sale) {
        String docType = "FACTURA".equals(sale.getDocumentType()) ? "Factura" : "Boleta";
        String serial = "FACTURA".equals(sale.getDocumentType()) ? "F001" : "B001";
        String number = String.format("%08d", sale.getId());
        return String.format("Comprobante %s %s-%s | SISTEMAS PERUNEC", docType, serial, number);
    }

    private String buildHtmlReceipt(SaleResponseDto sale) {
        String docType = "FACTURA".equals(sale.getDocumentType()) ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA";
        String serial = "FACTURA".equals(sale.getDocumentType()) ? "F001" : "B001";
        String number = String.format("%08d", sale.getId());

        BigDecimal totalAmount = sale.getTotalAmount();
        BigDecimal baseAmount = totalAmount.divide(BigDecimal.valueOf(1.18), 2, RoundingMode.HALF_UP);
        BigDecimal igv = totalAmount.subtract(baseAmount);

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
        String formattedDate = sale.getSaleDate() != null ? sale.getSaleDate().format(formatter) : "—";

        StringBuilder itemsHtml = new StringBuilder();
        if (sale.getItems() != null) {
            for (SaleItemResponseDto item : sale.getItems()) {
                BigDecimal itemTotal = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
                String serialNote = (item.getSerialNumbers() != null && !item.getSerialNumbers().isEmpty())
                        ? "<div style=\"font-size:11px;color:#64748b;margin-top:2px;font-family:monospace;\">S/N: "
                            + String.join(", ", item.getSerialNumbers()) + "</div>"
                        : "";
                itemsHtml.append(String.format("""
                    <tr>
                        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;color:#334155;">%s%s</td>
                        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;color:#64748b;text-align:center;">%d</td>
                        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;color:#64748b;text-align:right;">S/ %s</td>
                        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;color:#0f172a;font-weight:700;text-align:right;">S/ %s</td>
                    </tr>
                """, item.getProductName(), serialNote, item.getQuantity(),
                    item.getUnitPrice().setScale(2, RoundingMode.HALF_UP),
                    itemTotal.setScale(2, RoundingMode.HALF_UP)));
            }
        }

        String clientInfo = "";
        if (sale.getClientDocument() != null && !sale.getClientDocument().isBlank()) {
            clientInfo = String.format("""
                <tr>
                    <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;width:120px;">%s</td>
                    <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:600;">%s</td>
                </tr>
            """, sale.getClientDocumentType() != null ? sale.getClientDocumentType() : "Documento",
                sale.getClientDocument());
        }

        return String.format("""
            <!DOCTYPE html>
            <html lang="es">
            <head><meta charset="UTF-8"/></head>
            <body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
            <div style="max-width:580px;margin:30px auto;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(15,23,42,0.08);">

                <!-- Header -->
                <div style="background:linear-gradient(135deg,#0f172a 0%%,#1e293b 100%%);padding:32px;text-align:center;">
                    <div style="display:inline-block;background:rgba(255,255,255,0.1);border-radius:12px;padding:10px 16px;margin-bottom:12px;">
                        <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:2px;">PERUNEC</span>
                    </div>
                    <p style="margin:4px 0 0;font-size:11px;color:rgba(255,255,255,0.6);text-transform:uppercase;letter-spacing:1.5px;">Sistemas y Negocios Electrónicos</p>
                    <p style="margin:2px 0 0;font-size:11px;color:rgba(255,255,255,0.5);">Chiclayo, Lambayeque — Perú</p>
                    <p style="margin:2px 0 0;font-size:11px;color:rgba(255,255,255,0.4);">RUC: 20123456789</p>
                </div>

                <!-- Document Badge -->
                <div style="background-color:#f8fafc;border-bottom:1px dashed #e2e8f0;padding:20px;text-align:center;">
                    <p style="margin:0;font-size:12px;font-weight:800;color:#0f172a;letter-spacing:3px;text-transform:uppercase;">%s</p>
                    <p style="margin:6px 0 0;font-size:16px;font-weight:700;color:#334155;">%s-%s</p>
                </div>

                <div style="padding:28px 32px;">
                    <!-- Details -->
                    <table style="width:100%%;border-collapse:collapse;margin-bottom:20px;">
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;width:120px;">Fecha</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:600;">%s</td>
                        </tr>
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;">Método</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:600;">%s</td>
                        </tr>
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;">Cliente</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:700;">%s</td>
                        </tr>
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;">Código Verif.</td>
                            <td style="padding:6px 0;font-size:13px;color:#2563eb;font-weight:700;font-family:monospace;letter-spacing:0.5px;">%s</td>
                        </tr>
                        %s
                    </table>

                    <!-- Items Table -->
                    <table style="width:100%%;border-collapse:collapse;">
                        <thead>
                            <tr style="border-bottom:2px solid #e2e8f0;">
                                <th style="padding:10px 12px;font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;text-align:left;font-weight:700;">Producto</th>
                                <th style="padding:10px 12px;font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;text-align:center;font-weight:700;">Cant.</th>
                                <th style="padding:10px 12px;font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;text-align:right;font-weight:700;">Unit.</th>
                                <th style="padding:10px 12px;font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;text-align:right;font-weight:700;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            %s
                        </tbody>
                    </table>

                    <!-- Totals -->
                    <div style="margin-top:20px;border-top:2px solid #e2e8f0;padding-top:16px;">
                        <table style="width:100%%;border-collapse:collapse;">
                            <tr>
                                <td style="padding:4px 0;font-size:12px;color:#64748b;font-weight:600;">Op. Gravada:</td>
                                <td style="padding:4px 0;font-size:12px;color:#334155;font-weight:600;text-align:right;">S/ %s</td>
                            </tr>
                            <tr>
                                <td style="padding:4px 0;font-size:12px;color:#64748b;font-weight:600;">IGV (18%%):</td>
                                <td style="padding:4px 0;font-size:12px;color:#334155;font-weight:600;text-align:right;">S/ %s</td>
                            </tr>
                            <tr>
                                <td style="padding:8px 0 0;font-size:16px;color:#0f172a;font-weight:800;border-top:1px dashed #cbd5e1;">IMPORTE TOTAL:</td>
                                <td style="padding:8px 0 0;font-size:16px;color:#0f172a;font-weight:800;text-align:right;border-top:1px dashed #cbd5e1;">S/ %s</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <!-- Footer -->
                <div style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px;text-align:center;">
                    <p style="margin:0;font-size:10px;color:#94a3b8;">Representación impresa del comprobante de pago electrónico.</p>
                    <p style="margin:6px 0 0;font-size:11px;color:#64748b;font-weight:600;">¡Gracias por su preferencia!</p>
                </div>
            </div>
            </body>
            </html>
        """,
            docType, serial, number,
            formattedDate,
            sale.getPaymentMethod() != null ? sale.getPaymentMethod() : "—",
            sale.getClientName() != null ? sale.getClientName() : "PÚBLICO GENERAL",
            sale.getReceiptCode() != null ? sale.getReceiptCode() : "—",
            clientInfo,
            itemsHtml.toString(),
            baseAmount.setScale(2, RoundingMode.HALF_UP),
            igv.setScale(2, RoundingMode.HALF_UP),
            totalAmount.setScale(2, RoundingMode.HALF_UP)
        );
    }

    public void sendSupplierOrderEmail(com.perunec.backend.dto.SupplierOrderResponseDto order, String toEmail) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new RuntimeException("Error: La clave API de Brevo no está configurada.");
        }

        try {
            HttpClient client = HttpClient.newHttpClient();
            String htmlContent = buildSupplierOrderHtml(order);
            String escapedHtml = htmlContent
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
                
            String subject = "Orden de Reabastecimiento de Mercadería - ORD-" + String.format("%06d", order.getId());
            String supplierName = order.getSupplierContactName() != null ? order.getSupplierContactName() : order.getSupplierBusinessName();
            
            String jsonBody = String.format("""
                {
                  "sender": {
                    "name": "%s",
                    "email": "%s"
                  },
                  "to": [
                    {
                      "email": "%s",
                      "name": "%s"
                    }
                  ],
                  "subject": "%s",
                  "htmlContent": "%s"
                }
                """, senderName, senderEmail, toEmail, supplierName, subject, escapedHtml);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
                    .header("accept", "application/json")
                    .header("api-key", apiKey)
                    .header("content-type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 201 && response.statusCode() != 200) {
                log.error("Error al enviar correo de orden al proveedor. Codigo: {}, Respuesta: {}", response.statusCode(), response.body());
                throw new RuntimeException("Error al enviar correo: " + response.body());
            }
        } catch (Exception e) {
            log.error("Excepcion al enviar correo de orden al proveedor: ", e);
            throw new RuntimeException("Error al enviar correo: " + e.getMessage(), e);
        }
    }

    private String buildSupplierOrderHtml(com.perunec.backend.dto.SupplierOrderResponseDto order) {
        StringBuilder itemsHtml = new StringBuilder();
        for (com.perunec.backend.dto.SupplierOrderItemResponseDto item : order.getItems()) {
            itemsHtml.append(String.format("""
                <tr>
                    <td style="padding:10px 0;font-size:12px;color:#0f172a;font-weight:600;border-bottom:1px solid #f1f5f9;">
                        %s <br/>
                        <span style="font-size:10px;color:#64748b;font-family:monospace;">SKU Tienda: %s</span> | 
                        <span style="font-size:10px;color:#64748b;font-family:monospace;">Cód. Fabricante: %s</span>
                        %s
                    </td>
                    <td style="padding:10px 0;font-size:12px;color:#0f172a;font-weight:700;text-align:right;border-bottom:1px solid #f1f5f9;">%d u.</td>
                </tr>
            """, item.getProductName(), 
                 item.getProductSku() != null ? item.getProductSku() : "—",
                 item.getProductFactoryCode() != null ? item.getProductFactoryCode() : "—",
                 item.getNotes() != null && !item.getNotes().isBlank() ? "<br/><span style='font-size:10px;color:#475569;font-style:italic;'>Nota: " + item.getNotes() + "</span>" : "",
                 item.getQuantityRequested()));
        }

        return String.format("""
            <!DOCTYPE html>
            <html lang="es">
            <head><meta charset="UTF-8"/></head>
            <body style="margin:0;padding:0;background-color:#f8fafc;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
            <div style="max-width:580px;margin:30px auto;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(15,23,42,0.08);">
                
                <!-- Header -->
                <div style="background:linear-gradient(135deg,#0f172a 0%%,#1e293b 100%%);padding:32px;text-align:center;">
                    <div style="display:inline-block;background:rgba(255,255,255,0.1);border-radius:12px;padding:10px 16px;margin-bottom:12px;">
                        <span style="font-size:18px;font-weight:800;color:#ffffff;letter-spacing:1px;">ORDEN DE REABASTECIMIENTO</span>
                    </div>
                    <p style="margin:4px 0 0;font-size:13px;color:rgba(255,255,255,0.8);font-weight:bold;">SISTEMAS PERUNEC</p>
                    <p style="margin:2px 0 0;font-size:11px;color:rgba(255,255,255,0.5);">Chiclayo, Lambayeque — Perú</p>
                </div>

                <div style="padding:28px 32px;">
                    <table style="width:100%%;border-collapse:collapse;margin-bottom:20px;">
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;width:120px;">Orden Nro</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:700;">ORD-%06d</td>
                        </tr>
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;">Fecha</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:600;">%s</td>
                        </tr>
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;">Proveedor</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:700;">%s</td>
                        </tr>
                        <tr>
                            <td style="padding:6px 0;font-size:12px;color:#94a3b8;font-weight:700;text-transform:uppercase;">Contacto</td>
                            <td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:650;">%s (Tlf: %s)</td>
                        </tr>
                    </table>

                    <h4 style="margin:24px 0 8px;font-size:11px;font-weight:850;color:#64748b;text-transform:uppercase;letter-spacing:1px;border-b:1px solid #e2e8f0;padding-bottom:6px;">Detalle de Artículos Solicitados</h4>
                    <table style="width:100%%;border-collapse:collapse;margin-bottom:24px;">
                        <thead>
                            <tr style="border-b:2px solid #e2e8f0;">
                                <th style="text-align:left;font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;padding-bottom:8px;">Producto</th>
                                <th style="text-align:right;font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;padding-bottom:8px;">Cant. Solicitada</th>
                            </tr>
                        </thead>
                        <tbody>
                            %s
                        </tbody>
                    </table>

                    %s
                </div>

                <div style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:20px;text-align:center;">
                    <p style="margin:0;font-size:10px;color:#94a3b8;">Este documento es un requerimiento formal de mercadería emitido por el sistema.</p>
                </div>
            </div>
            </body>
            </html>
        """,
            order.getId(),
            order.getOrderDate().toString(),
            order.getSupplierBusinessName(),
            order.getSupplierContactName() != null ? order.getSupplierContactName() : "—",
            order.getSupplierPhone() != null ? order.getSupplierPhone() : "—",
            itemsHtml.toString(),
            order.getNotes() != null && !order.getNotes().isBlank() 
                ? "<div style='margin-top:20px;padding:12px 16px;background-color:#f8fafc;border-left:4px solid #cbd5e1;border-radius:4px;'><span style='font-size:10px;color:#94a3b8;font-weight:700;text-transform:uppercase;display:block;margin-bottom:4px;'>Instrucciones / Notas Generales</span><p style='margin:0;font-size:12px;color:#475569;font-style:italic;line-height:relaxed;'>" + order.getNotes() + "</p></div>" 
                : ""
        );
    }

    public void sendDriverInfractionEmail(String adminEmail, Long orderId, String driverName, String reason) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("Brevo API key not configured, skipping infraction email.");
            return;
        }

        try {
            HttpClient client = HttpClient.newHttpClient();
            
            String htmlContent = String.format("""
                <!DOCTYPE html>
                <html>
                <body style="font-family: Arial, sans-serif; color: #333333;">
                    <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                        <h2 style="color: #e53e3e;">Reporte de Infracción de Reparto</h2>
                        <p>Se ha registrado una infracción de reparto en el sistema por el almacenero.</p>
                        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;"/>
                        <p><strong>Pedido ID:</strong> #%%d</p>
                        <p><strong>Repartidor:</strong> %%s</p>
                        <p><strong>Motivo/Detalle de la Infracción:</strong></p>
                        <blockquote style="background-color: #fff5f5; border-left: 4px solid #e53e3e; padding: 15px; margin: 10px 0; font-style: italic;">
                            %%s
                        </blockquote>
                        <p style="font-size: 12px; color: #718096; margin-top: 30px;">Este es un mensaje automático del Sistema PeruNec.</p>
                    </div>
                </body>
                </html>
                """, orderId, driverName, reason);

            String escapedHtml = htmlContent
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");

            String jsonBody = String.format("""
                {
                  "sender": {
                    "name": "%s",
                    "email": "%s"
                  },
                  "to": [
                    {
                      "email": "%s",
                      "name": "Administrador PeruNec"
                    }
                  ],
                  "subject": "ALERTA: Infracción de Reparto - Pedido #%d",
                  "htmlContent": "%s"
                }
                """, senderName, senderEmail, adminEmail, orderId, escapedHtml);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
                    .header("accept", "application/json")
                    .header("api-key", apiKey)
                    .header("content-type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 201 && response.statusCode() != 200) {
                log.error("Error al enviar correo de infracción. Codigo: {}, Respuesta: {}", response.statusCode(), response.body());
            }
        } catch (Exception e) {
            log.error("Excepcion al enviar correo de infracción: ", e);
        }
    }
}
