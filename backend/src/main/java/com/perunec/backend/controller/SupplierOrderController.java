package com.perunec.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import com.perunec.backend.dto.SupplierOrderRequestDto;
import com.perunec.backend.dto.SupplierOrderResponseDto;
import com.perunec.backend.dto.SupplierOrderReceiptDto;
import com.perunec.backend.service.SupplierOrderService;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/supplier-orders")
@PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
public class SupplierOrderController {

    private final SupplierOrderService service;
    private final com.perunec.backend.service.EmailService emailService;

    public SupplierOrderController(
            SupplierOrderService service,
            com.perunec.backend.service.EmailService emailService
    ) {
        this.service = service;
        this.emailService = emailService;
    }

    @PostMapping("/{id}/send-email")
    public void sendEmail(
            @PathVariable Long id,
            @RequestBody java.util.Map<String, String> body
    ) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("El correo del proveedor es obligatorio.");
        }
        
        // Find order
        List<SupplierOrderResponseDto> orders = service.findAllSupplierOrders();
        SupplierOrderResponseDto match = orders.stream()
                .filter(o -> o.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Orden no encontrada."));
                
        emailService.sendSupplierOrderEmail(match, email.trim());
    }

    @PostMapping
    public SupplierOrderResponseDto create(@Valid @RequestBody SupplierOrderRequestDto dto) {
        return service.createSupplierOrder(dto);
    }

    @PutMapping("/{id}")
    public SupplierOrderResponseDto update(
            @PathVariable Long id,
            @Valid @RequestBody SupplierOrderRequestDto dto
    ) {
        return service.updateSupplierOrder(id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.deleteSupplierOrder(id);
    }

    @GetMapping
    public List<SupplierOrderResponseDto> getAllOrders() {
        return service.findAllSupplierOrders();
    }

    @PutMapping("/{id}/receive")
    public SupplierOrderResponseDto receive(
            @PathVariable Long id,
            @Valid @RequestBody SupplierOrderReceiptDto dto
    ) {
        return service.receiveSupplierOrder(id, dto);
    }
}
