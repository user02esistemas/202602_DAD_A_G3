package com.perunec.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.perunec.backend.dto.ProductCreateRequestDto;
import com.perunec.backend.dto.ProductResponseDto;
import com.perunec.backend.dto.ProductUpdateRequestDto;
import com.perunec.backend.service.ProductService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService service;

    public ProductController(
            ProductService service
    ) {
        this.service = service;
    }

    @GetMapping
    public List<ProductResponseDto> getAll() {

        return service.findAll();

    }

    @GetMapping("/{id}")
    public ProductResponseDto getById(
            @PathVariable
            Long id
    ) {

        return service.findById(id);

    }

    @PostMapping(
            consumes = "multipart/form-data"
    )
    public ProductResponseDto create(

            @Valid
            @RequestPart("data")
            ProductCreateRequestDto dto,

            @RequestPart(
                    value = "image",
                    required = false
            )
            MultipartFile image

    ) {

        return service.create(
                dto,
                image
        );

    }

    @PutMapping(
            value = "/{id}",
            consumes = "multipart/form-data"
    )
    public ProductResponseDto update(

            @PathVariable
            Long id,

            @Valid
            @RequestPart("data")
            ProductUpdateRequestDto dto,

            @RequestPart(
                    value = "image",
                    required = false
            )
            MultipartFile image

    ) {

        return service.update(
                id,
                dto,
                image
        );

    }

    @PatchMapping("/{id}/inactive")
    public ProductResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);

    }

    @PatchMapping("/{id}/active")
    public ProductResponseDto activate(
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