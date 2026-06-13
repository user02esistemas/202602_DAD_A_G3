package com.perunec.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.BrandCreateRequestDto;
import com.perunec.backend.dto.BrandResponseDto;
import com.perunec.backend.dto.BrandUpdateRequestDto;
import com.perunec.backend.service.BrandService;

import jakarta.validation.Valid;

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
    public List<BrandResponseDto> getAll() {

        return service.findAll();
    }

    @GetMapping("/{id}")
    public BrandResponseDto getById(
            @PathVariable
            Long id
    ) {

        return service.findById(id);
    }

    @PostMapping
    public BrandResponseDto create(
            @Valid
            @RequestBody
            BrandCreateRequestDto dto
    ) {

        return service.create(dto);
    }

    @PutMapping("/{id}")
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
    public BrandResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);
    }

    @PatchMapping("/{id}/active")
    public BrandResponseDto activate(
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
