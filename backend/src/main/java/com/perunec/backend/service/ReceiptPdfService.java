package com.perunec.backend.service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;

import com.perunec.backend.dto.OrderResponseDto;
import com.perunec.backend.dto.SaleItemResponseDto;

@Service
public class ReceiptPdfService {

    private static final double PAGE_WIDTH = 595.0;
    private static final double PAGE_HEIGHT = 842.0;
    private static final DateTimeFormatter DATE_TIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    public byte[] renderOrderReceiptPdf(OrderResponseDto order) {
        boolean isFactura = "FACTURA".equalsIgnoreCase(order.getDocumentType());
        String docTitle = isFactura ? "FACTURA ELECTRONICA" : "BOLETA DE VENTA ELECTRONICA";
        String series = (isFactura ? "F001-" : "B001-") + String.format("%08d", order.getId() != null ? order.getId() : 0L);
        String verifyCode = (order.getReceiptCode() != null && !order.getReceiptCode().isBlank())
                ? order.getReceiptCode()
                : "ORD-" + (order.getId() != null ? order.getId() : 0L);

        List<StringBuilder> pages = new ArrayList<>();
        StringBuilder stream = new StringBuilder();
        pages.add(stream);

        // Corporate navy header banner
        drawRect(stream, 40, 742, 515, 68, "0.059 0.090 0.165 rg");
        drawText(stream, "F2", 18, 56, 782, "PERUNEC", "1 1 1 rg");
        drawText(stream, "F2", 10, 146, 783, "SAC", "0.89 0.10 0.13 rg");
        drawText(stream, "F1", 9, 56, 766, "Sistemas y Negocios Electronicos  |  RUC: 20123456789", "0.85 0.89 0.94 rg");
        drawText(stream, "F1", 8.5, 56, 753, "Chiclayo, Lambayeque - Peru  |  Comprobante Digital", "0.70 0.76 0.84 rg");

        // Document badge box on right
        drawRectWithBorder(stream, 355, 750, 186, 52, "1 1 1 rg", "0.80 0.84 0.90 RG");
        drawText(stream, "F2", 8.5, 365, 785, docTitle, "0.06 0.09 0.16 rg");
        drawText(stream, "F2", 12, 365, 768, series, "0.89 0.10 0.13 rg");
        drawText(stream, "F1", 8.5, 365, 756, "Pedido #" + (order.getId() != null ? order.getId() : "-"), "0.39 0.45 0.55 rg");

        // Verification & claims code bar
        drawRectWithBorder(stream, 40, 704, 515, 28, "0.95 0.97 0.99 rg", "0.80 0.84 0.90 RG");
        drawText(stream, "F2", 9.5, 52, 715, "CODIGO DE VERIFICACION / RECLAMOS: " + verifyCode, "0.11 0.31 0.85 rg");
        String statusLabel = order.getStatus() != null ? order.getStatus().toUpperCase(Locale.ROOT) : "RECIBIDO";
        drawText(stream, "F2", 9, 430, 715, "ESTADO: " + statusLabel, "0.06 0.09 0.16 rg");

        // Customer & order info
        double y = 684;
        String saleDate = order.getSaleDate() != null ? order.getSaleDate().format(DATE_TIME_FMT) : "-";
        String estDelivery = order.getEstimatedDelivery() != null ? order.getEstimatedDelivery().format(DATE_FMT) : "-";
        String clientName = blankFallback(order.getClientName(), "Cliente PeruNec");
        String clientDoc = blankFallback(order.getClientDocument(), "-");
        String clientPhone = blankFallback(order.getClientPhone(), "-");
        String payment = formatPayment(order);
        String address = blankFallback(order.getShippingAddress(), "-");
        if (order.getShippingCity() != null && !order.getShippingCity().isBlank()) {
            address = address + ", " + order.getShippingCity();
        }

        drawText(stream, "F2", 8.5, 42, y, "DATOS DEL CLIENTE", "0.39 0.45 0.55 rg");
        drawText(stream, "F2", 8.5, 315, y, "INFORMACION DE ENTREGA Y PAGO", "0.39 0.45 0.55 rg");
        y -= 14;
        drawText(stream, "F2", 9.5, 42, y, "Cliente: ", "0.28 0.33 0.41 rg");
        drawText(stream, "F1", 9.5, 92, y, truncate(clientName, 36), "0.06 0.09 0.16 rg");
        drawText(stream, "F2", 9.5, 315, y, "Fecha emision: ", "0.28 0.33 0.41 rg");
        drawText(stream, "F1", 9.5, 395, y, saleDate, "0.06 0.09 0.16 rg");

        y -= 14;
        drawText(stream, "F2", 9.5, 42, y, "DNI / Doc: ", "0.28 0.33 0.41 rg");
        drawText(stream, "F1", 9.5, 98, y, truncate(clientDoc, 30), "0.06 0.09 0.16 rg");
        drawText(stream, "F2", 9.5, 315, y, "Metodo pago: ", "0.28 0.33 0.41 rg");
        drawText(stream, "F1", 9.5, 390, y, truncate(payment, 30), "0.06 0.09 0.16 rg");

        y -= 14;
        drawText(stream, "F2", 9.5, 42, y, "Telefono: ", "0.28 0.33 0.41 rg");
        drawText(stream, "F1", 9.5, 94, y, truncate(clientPhone, 28), "0.06 0.09 0.16 rg");
        drawText(stream, "F2", 9.5, 315, y, "Entrega est.: ", "0.28 0.33 0.41 rg");
        drawText(stream, "F1", 9.5, 388, y, estDelivery, "0.06 0.09 0.16 rg");

        y -= 14;
        drawText(stream, "F2", 9.5, 42, y, "Direccion: ", "0.28 0.33 0.41 rg");
        List<String> addressLines = wrapText(address, 82);
        for (int i = 0; i < addressLines.size(); i++) {
            drawText(stream, "F1", 9.5, i == 0 ? 96 : 42, y, addressLines.get(i), "0.06 0.09 0.16 rg");
            if (i < addressLines.size() - 1) y -= 12;
        }

        // Table header
        y -= 24;
        y = drawTableHeader(stream, y);

        // Items rows
        List<SaleItemResponseDto> items = order.getItems() != null ? order.getItems() : List.of();
        String upperStatus = order.getStatus() != null ? order.getStatus().toUpperCase(Locale.ROOT) : "RECIBIDO";
        boolean isAwaitingPacking = "RECIBIDO".equals(upperStatus) || "PENDIENTE".equals(upperStatus) || "PENDIENTE_PAGO".equals(upperStatus);
        for (SaleItemResponseDto item : items) {
            List<String> nameLines = wrapText(blankFallback(item.getProductName(), "Producto"), 52);
            List<String> metaLines = new ArrayList<>();
            if (item.getSku() != null && !item.getSku().isBlank()) {
                metaLines.add("SKU: " + item.getSku());
            }
            if (item.getSerialNumbers() != null && !item.getSerialNumbers().isEmpty()) {
                metaLines.addAll(wrapText("S/N: " + String.join(", ", item.getSerialNumbers()), 58));
            } else if (Boolean.TRUE.equals(item.getRequiresSerial())) {
                metaLines.add(isAwaitingPacking
                        ? "S/N: Pendiente de asignacion en almacen"
                        : "S/N: Sin serie registrada en despacho");
            }
            double rowHeight = Math.max(22, (nameLines.size() * 12) + (metaLines.size() * 10) + 10);

            if (y - rowHeight < 120) {
                drawFooter(stream, verifyCode);
                stream = new StringBuilder();
                pages.add(stream);
                y = 786;
                drawText(stream, "F2", 11, 42, y, "PERUNEC SAC - " + series + " (Continuacion)", "0.06 0.09 0.16 rg");
                y -= 18;
                y = drawTableHeader(stream, y);
            }

            double rowTop = y;
            for (String line : nameLines) {
                drawText(stream, "F2", 9.5, 48, y, line, "0.06 0.09 0.16 rg");
                y -= 12;
            }
            for (String meta : metaLines) {
                drawText(stream, "F1", 8.2, 48, y, meta, "0.28 0.33 0.41 rg");
                y -= 10;
            }

            String qtyText = String.valueOf(item.getQuantity() != null ? item.getQuantity() : 0);
            String unitText = money(item.getUnitPrice());
            String amountText = money(item.getAmount());
            drawText(stream, "F1", 9.5, 368, rowTop, qtyText, "0.06 0.09 0.16 rg");
            drawText(stream, "F1", 9.5, 418, rowTop, unitText, "0.28 0.33 0.41 rg");
            drawText(stream, "F2", 9.5, 488, rowTop, amountText, "0.06 0.09 0.16 rg");

            y -= 4;
            drawLine(stream, 40, y, 555, y, "0.89 0.91 0.94 RG");
            y -= 14;
        }

        if (y < 140) {
            drawFooter(stream, verifyCode);
            stream = new StringBuilder();
            pages.add(stream);
            y = 770;
        }

        // Totals breakdown
        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal shipping = order.getShippingCost() != null ? order.getShippingCost() : BigDecimal.ZERO;
        BigDecimal opGravada = total.divide(BigDecimal.valueOf(1.18), 2, RoundingMode.HALF_UP);
        BigDecimal igv = total.subtract(opGravada);

        y -= 6;
        if (shipping.compareTo(BigDecimal.ZERO) > 0) {
            drawText(stream, "F1", 9.5, 360, y, "Costo de envio:", "0.39 0.45 0.55 rg");
            drawText(stream, "F1", 9.5, 486, y, money(shipping), "0.06 0.09 0.16 rg");
            y -= 15;
        }
        drawText(stream, "F1", 9.5, 360, y, "Op. Gravada:", "0.39 0.45 0.55 rg");
        drawText(stream, "F1", 9.5, 486, y, money(opGravada), "0.06 0.09 0.16 rg");
        y -= 15;
        drawText(stream, "F1", 9.5, 360, y, "IGV (18%):", "0.39 0.45 0.55 rg");
        drawText(stream, "F1", 9.5, 486, y, money(igv), "0.06 0.09 0.16 rg");
        y -= 12;
        drawRectWithBorder(stream, 348, y - 20, 207, 26, "0.059 0.090 0.165 rg", "0.059 0.090 0.165 RG");
        drawText(stream, "F2", 10.5, 358, y - 10, "IMPORTE TOTAL:", "1 1 1 rg");
        drawText(stream, "F2", 11, 482, y - 10, money(total), "1 1 1 rg");

        drawFooter(stream, verifyCode);

        return assemblePdf(pages);
    }

    private double drawTableHeader(StringBuilder stream, double y) {
        drawRect(stream, 40, y - 6, 515, 22, "0.059 0.090 0.165 rg");
        drawText(stream, "F2", 8.5, 48, y + 1, "PRODUCTO / SKU / N DE SERIE (S/N)", "1 1 1 rg");
        drawText(stream, "F2", 8.5, 362, y + 1, "CANT.", "1 1 1 rg");
        drawText(stream, "F2", 8.5, 418, y + 1, "P. UNIT.", "1 1 1 rg");
        drawText(stream, "F2", 8.5, 488, y + 1, "IMPORTE", "1 1 1 rg");
        return y - 24;
    }

    private void drawFooter(StringBuilder stream, String verifyCode) {
        drawLine(stream, 40, 62, 555, 62, "0.89 0.91 0.94 RG");
        drawText(
                stream,
                "F1",
                8.5,
                42,
                48,
                "Conserva este comprobante digital. Para reclamos o garantias presenta el codigo " + verifyCode
                        + " o el S/N del producto en tienda.",
                "0.39 0.45 0.55 rg"
        );
    }

    private void drawRect(StringBuilder stream, double x, double y, double w, double h, String fillColor) {
        stream.append("q\n")
                .append(fillColor).append("\n")
                .append(fmt(x)).append(" ").append(fmt(y)).append(" ")
                .append(fmt(w)).append(" ").append(fmt(h)).append(" re f\nQ\n");
    }

    private void drawRectWithBorder(
            StringBuilder stream,
            double x,
            double y,
            double w,
            double h,
            String fillColor,
            String strokeColor
    ) {
        stream.append("q\n")
                .append(fillColor).append("\n")
                .append(strokeColor).append("\n0.75 w\n")
                .append(fmt(x)).append(" ").append(fmt(y)).append(" ")
                .append(fmt(w)).append(" ").append(fmt(h)).append(" re B\nQ\n");
    }

    private void drawLine(StringBuilder stream, double x1, double y1, double x2, double y2, String strokeColor) {
        stream.append("q\n")
                .append(strokeColor).append("\n0.6 w\n")
                .append(fmt(x1)).append(" ").append(fmt(y1)).append(" m ")
                .append(fmt(x2)).append(" ").append(fmt(y2)).append(" l S\nQ\n");
    }

    private void drawText(
            StringBuilder stream,
            String font,
            double size,
            double x,
            double y,
            String text,
            String colorCmd
    ) {
        stream.append("BT\n")
                .append(colorCmd).append("\n")
                .append("/").append(font).append(" ").append(fmt(size)).append(" Tf\n")
                .append("1 0 0 1 ").append(fmt(x)).append(" ").append(fmt(y)).append(" Tm\n")
                .append("(").append(escapePdfString(text)).append(") Tj\nET\n");
    }

    private byte[] assemblePdf(List<StringBuilder> pageStreams) {
        // Object layout:
        // 1: Catalog
        // 2: Pages
        // 3: Font F1 (Helvetica /WinAnsiEncoding)
        // 4: Font F2 (Helvetica-Bold /WinAnsiEncoding)
        // Per page i (0..n-1): obj (5 + 2*i) = Page, obj (6 + 2*i) = Contents
        int pageCount = pageStreams.size();
        int totalObjects = 4 + pageCount * 2;
        List<Integer> offsets = new ArrayList<>(totalObjects + 1);
        offsets.add(0);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        writeAscii(out, "%PDF-1.4\n");

        // 1: Catalog
        offsets.add(out.size());
        writeAscii(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        // 2: Pages
        offsets.add(out.size());
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pageCount; i++) {
            if (i > 0) kids.append(" ");
            kids.append(5 + i * 2).append(" 0 R");
        }
        writeAscii(out, "2 0 obj\n<< /Type /Pages /Kids [" + kids + "] /Count " + pageCount + " >>\nendobj\n");

        // 3 & 4: Fonts
        offsets.add(out.size());
        writeAscii(out, "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n");
        offsets.add(out.size());
        writeAscii(out, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n");

        for (int i = 0; i < pageCount; i++) {
            int pageObj = 5 + i * 2;
            int contentObj = pageObj + 1;

            offsets.add(out.size());
            writeAscii(
                    out,
                    pageObj + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "
                            + fmt(PAGE_WIDTH) + " " + fmt(PAGE_HEIGHT)
                            + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "
                            + contentObj + " 0 R >>\nendobj\n"
            );

            byte[] contentBytes = pageStreams.get(i).toString().getBytes(StandardCharsets.ISO_8859_1);
            offsets.add(out.size());
            writeAscii(out, contentObj + " 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
            out.writeBytes(contentBytes);
            writeAscii(out, "\nendstream\nendobj\n");
        }

        int xrefOffset = out.size();
        writeAscii(out, "xref\n0 " + (totalObjects + 1) + "\n");
        writeAscii(out, "0000000000 65535 f \n");
        for (int i = 1; i <= totalObjects; i++) {
            writeAscii(out, String.format("%010d 00000 n \n", offsets.get(i)));
        }
        writeAscii(
                out,
                "trailer\n<< /Size " + (totalObjects + 1) + " /Root 1 0 R >>\nstartxref\n"
                        + xrefOffset + "\n%%EOF\n"
        );
        return out.toByteArray();
    }

    private static void writeAscii(ByteArrayOutputStream out, String text) {
        out.writeBytes(text.getBytes(StandardCharsets.ISO_8859_1));
    }

    private static String escapePdfString(String raw) {
        if (raw == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch == '\\') {
                sb.append("\\\\");
            } else if (ch == '(') {
                sb.append("\\(");
            } else if (ch == ')') {
                sb.append("\\)");
            } else if (ch == '\u2022') {
                sb.append("\\225");
            } else if (ch == '\u2014' || ch == '\u2013') {
                sb.append("-");
            } else if (ch >= 0x20 && ch <= 0xFF && (ch < 0x7F || ch >= 0xA0)) {
                sb.append(ch);
            } else if (ch == '\t' || ch == '\n' || ch == '\r') {
                sb.append(' ');
            } else {
                sb.append('?');
            }
        }
        return sb.toString();
    }

    private static List<String> wrapText(String text, int maxChars) {
        List<String> lines = new ArrayList<>();
        if (text == null || text.isBlank()) {
            lines.add("-");
            return lines;
        }
        String[] words = text.trim().split("\\s+");
        StringBuilder current = new StringBuilder();
        for (String word : words) {
            if (current.length() + word.length() + (current.length() > 0 ? 1 : 0) > maxChars) {
                if (current.length() > 0) {
                    lines.add(current.toString());
                    current.setLength(0);
                }
                while (word.length() > maxChars) {
                    lines.add(word.substring(0, maxChars));
                    word = word.substring(maxChars);
                }
            }
            if (current.length() > 0) current.append(' ');
            current.append(word);
        }
        if (current.length() > 0) lines.add(current.toString());
        return lines;
    }

    private static String formatPayment(OrderResponseDto order) {
        String method = blankFallback(order.getPaymentMethod(), "Por definir").replace('_', ' ').toUpperCase(Locale.ROOT);
        if (order.getDemoCardLastFour() != null && !order.getDemoCardLastFour().isBlank()) {
            return method + " (**** " + order.getDemoCardLastFour() + ")";
        }
        return method;
    }

    private static String money(BigDecimal value) {
        BigDecimal safe = value != null ? value : BigDecimal.ZERO;
        return "S/ " + safe.setScale(2, RoundingMode.HALF_UP);
    }

    private static String blankFallback(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value.trim() : fallback;
    }

    private static String truncate(String value, int max) {
        if (value == null || value.length() <= max) return value;
        return value.substring(0, Math.max(0, max - 3)) + "...";
    }

    private static String fmt(double value) {
        return String.format(Locale.US, "%.2f", value);
    }
}
