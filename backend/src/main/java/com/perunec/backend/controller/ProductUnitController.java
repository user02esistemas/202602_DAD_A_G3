package com.perunec.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.ProductUnitRegisterRequestDto;
import com.perunec.backend.dto.ProductUnitResponseDto;
import com.perunec.backend.service.ProductUnitService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/product-units")
@PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO', 'CAJERO')")
public class ProductUnitController {

    private final ProductUnitService service;

    public ProductUnitController(ProductUnitService service) {
        this.service = service;
    }

    @GetMapping("/product/{productId}")
    public List<ProductUnitResponseDto> listByProduct(@PathVariable Long productId) {
        return service.listByProduct(productId);
    }

    @GetMapping("/available/{productId}")
    public List<ProductUnitResponseDto> listAvailableByProduct(@PathVariable Long productId) {
        return service.listAvailableByProduct(productId);
    }

    @GetMapping("/lookup")
    public ProductUnitResponseDto lookupBySerial(@RequestParam String serial) {
        return service.lookupBySerial(serial);
    }

    @PostMapping("/product/{productId}")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ProductUnitResponseDto> registerUnits(
            @PathVariable Long productId,
            @Valid @RequestBody ProductUnitRegisterRequestDto dto
    ) {
        return service.registerUnits(
                productId,
                dto.getSerialNumbers(),
                dto.getNotes(),
                dto.isIncreaseStock()
        );
    }

    @PatchMapping("/{id}/status")
    public ProductUnitResponseDto updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.get("status");
        String notes = body.get("notes");
        return service.updateStatus(id, status, notes);
    }
}
