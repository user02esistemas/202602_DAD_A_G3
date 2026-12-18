package com.perunec.backend.controller;

import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.SaleRequestDto;
import com.perunec.backend.dto.SaleResponseDto;
import com.perunec.backend.service.SaleService;
import com.perunec.backend.service.EmailService;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/sales")
@PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO')")
public class SaleController {

    private final SaleService service;
    private final EmailService emailService;

    public SaleController(
            SaleService service,
            EmailService emailService
    ) {
        this.service = service;
        this.emailService = emailService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SaleResponseDto createSale(
            @Valid
            @RequestBody
            SaleRequestDto dto
    ) {
        return service.createSale(dto);
    }

    @GetMapping
    public List<SaleResponseDto> getAll() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public SaleResponseDto getById(
            @PathVariable
            Long id
    ) {
        return service.findById(id);
    }

    @GetMapping("/code/{receiptCode}")
    public SaleResponseDto getByReceiptCode(
            @PathVariable
            String receiptCode
    ) {
        return service.findByReceiptCode(receiptCode);
    }

    @PostMapping("/{id}/send-email")
    public Map<String, String> sendReceiptEmail(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("El correo electrónico es obligatorio.");
        }

        SaleResponseDto sale = service.findById(id);
        emailService.sendReceiptEmail(sale, email.trim());

        return Map.of("message", "Comprobante enviado correctamente a " + email.trim());
    }
}
