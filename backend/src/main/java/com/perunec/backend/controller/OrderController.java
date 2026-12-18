package com.perunec.backend.controller;

import com.perunec.backend.dto.CheckoutRequestDto;
import com.perunec.backend.dto.OrderResponseDto;
import com.perunec.backend.dto.OrderStatusUpdateRequestDto;
import com.perunec.backend.service.OrderService;
import com.perunec.backend.service.ReceiptPdfService;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
public class OrderController {

    private final OrderService service;
    private final ReceiptPdfService receiptPdfService;

    public OrderController(OrderService service, ReceiptPdfService receiptPdfService) {
        this.service = service;
        this.receiptPdfService = receiptPdfService;
    }

    @PostMapping("/checkout")
    public OrderResponseDto checkout(
            Authentication authentication,
            @Valid @RequestBody CheckoutRequestDto dto
    ) {
        return service.checkout(authentication.getName(), dto);
    }

    @GetMapping
    public List<OrderResponseDto> myOrders(Authentication authentication) {
        return service.myOrders(authentication.getName());
    }

    @GetMapping("/todos")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO', 'ALMACENERO')")
    public List<OrderResponseDto> getAllOrders() {
        return service.getAllOrders();
    }

    @GetMapping("/{id}/boleta")
    public ResponseEntity<byte[]> downloadReceipt(
            @PathVariable Long id,
            Authentication authentication
    ) {
        OrderResponseDto order = service.findOwnedOrder(id, authentication.getName());
        byte[] pdf = receiptPdfService.renderOrderReceiptPdf(order);
        String code = (order.getReceiptCode() != null && !order.getReceiptCode().isBlank())
                ? order.getReceiptCode().replaceAll("[^A-Za-z0-9_-]", "")
                : String.valueOf(order.getId());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(
                ContentDisposition.attachment().filename("Boleta_" + code + ".pdf").build()
        );
        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO', 'CAJERO')")
    public OrderResponseDto updateStatus(
            @PathVariable Long id,
            @RequestParam(required = false) String status,
            @RequestBody(required = false) OrderStatusUpdateRequestDto body
    ) {
        String targetStatus = (body != null && body.getStatus() != null && !body.getStatus().isBlank())
                ? body.getStatus().trim()
                : status;
        if (targetStatus == null || targetStatus.isBlank()) {
            throw new IllegalArgumentException("El estado del pedido es obligatorio.");
        }
        return service.updateStatus(id, targetStatus, body != null ? body.getSerialAssignments() : null);
    }
}
