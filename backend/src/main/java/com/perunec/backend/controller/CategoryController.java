package com.perunec.backend.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.web.multipart.MultipartFile;

import com.perunec.backend.dto.CategoryCreateRequestDto;
import com.perunec.backend.dto.CategoryResponseDto;
import com.perunec.backend.dto.CategoryUpdateRequestDto;
import com.perunec.backend.service.CategoryService;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService service;

    public CategoryController(
            CategoryService service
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
    public CategoryResponseDto getById(
            @PathVariable
            Long id
    ) {

        return service.findById(id);
    }

    @PostMapping(
            consumes = "multipart/form-data"
    )
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public CategoryResponseDto create(
            @Valid
            @RequestPart("data")
            CategoryCreateRequestDto dto,
            @RequestPart(value = "image", required = false)
            MultipartFile image
    ) {

        return service.create(dto, image);
    }

    @PutMapping(
            value = "/{id}",
            consumes = "multipart/form-data"
    )
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public CategoryResponseDto update(
            @PathVariable
            Long id,
            @Valid
            @RequestPart("data")
            CategoryUpdateRequestDto dto,
            @RequestPart(value = "image", required = false)
            MultipartFile image
    ) {

        return service.update(id, dto, image);
    }

    @PatchMapping("/{id}/inactive")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public CategoryResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public CategoryResponseDto activate(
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
