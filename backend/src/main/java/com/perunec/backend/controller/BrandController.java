package com.perunec.backend.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.BrandCreateRequestDto;
import com.perunec.backend.dto.BrandResponseDto;
import com.perunec.backend.dto.BrandUpdateRequestDto;
import com.perunec.backend.service.BrandService;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/brands")
public class BrandController {

    private final BrandService service;

    public BrandController(
            BrandService service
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
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO', 'ALMACENERO', 'REPARTIDOR', 'PERSONAL')")
    public BrandResponseDto getById(
            @PathVariable
            Long id
    ) {

        return service.findById(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public BrandResponseDto create(
            @Valid
            @RequestBody
            BrandCreateRequestDto dto
    ) {

        return service.create(dto);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public BrandResponseDto update(
            @PathVariable
            Long id,
            @Valid
            @RequestBody
            BrandUpdateRequestDto dto
    ) {

        return service.update(id, dto);
    }

    @PatchMapping("/{id}/inactive")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public BrandResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public BrandResponseDto activate(
            @PathVariable
            Long id
    ) {

        return service.activate(id);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable
            Long id
    ) {

        service.delete(id);
    }
}
