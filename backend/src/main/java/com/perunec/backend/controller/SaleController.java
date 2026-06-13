package com.perunec.backend.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.SaleRequestDto;
import com.perunec.backend.dto.SaleResponseDto;
import com.perunec.backend.service.SaleService;

@RestController
@RequestMapping("/api/sales")
public class SaleController {

    private final SaleService service;

    public SaleController(
            SaleService service
    ) {
        this.service = service;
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
}
