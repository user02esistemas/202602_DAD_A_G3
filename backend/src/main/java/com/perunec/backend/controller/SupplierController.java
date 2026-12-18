package com.perunec.backend.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.SupplierCreateRequestDto;
import com.perunec.backend.dto.SupplierResponseDto;
import com.perunec.backend.dto.SupplierUpdateRequestDto;
import com.perunec.backend.service.SupplierService;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/suppliers")
@PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
public class SupplierController {

    private final SupplierService service;

    public SupplierController(
            SupplierService service
    ) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<?> getAll(
            @RequestParam(required = false)
            Integer page
    ) {
        if (page == null) {
            return ResponseEntity.ok(service.findAll());
        }
        return ResponseEntity.ok(service.findAll(page));
    }

    @GetMapping("/{id}")
    public SupplierResponseDto getById(
            @PathVariable
            Long id
    ) {

        return service.findById(id);
    }

    @PostMapping
    public SupplierResponseDto create(
            @Valid
            @RequestBody
            SupplierCreateRequestDto dto
    ) {

        return service.create(dto);
    }

    @PutMapping("/{id}")
    public SupplierResponseDto update(
            @PathVariable
            Long id,
            @Valid
            @RequestBody
            SupplierUpdateRequestDto dto
    ) {

        return service.update(id, dto);
    }

    @PatchMapping("/{id}/inactive")
    public SupplierResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);
    }

    @PatchMapping("/{id}/active")
    public SupplierResponseDto activate(
            @PathVariable
            Long id
    ) {

        return service.activate(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable
            Long id
    ) {

        service.delete(id);
    }
}
