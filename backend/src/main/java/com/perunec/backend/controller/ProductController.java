package com.perunec.backend.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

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
    public ResponseEntity<?> getAll(
            @RequestParam(required = false)
            Integer page,
            @RequestParam(required = false)
            String buscar
    ) {
        if (buscar != null) {
            return ResponseEntity.ok(service.findPublic(buscar));
        }
        if (page == null) {
            return ResponseEntity.ok(service.findAll());
        }
        return ResponseEntity.ok(service.findAll(page));
    }

    @GetMapping("/public")
    public List<ProductResponseDto> publicProducts(
            @RequestParam(required = false)
            String buscar
    ) {
        return service.findPublic(buscar);
    }

    @GetMapping("/sugerencias")
    public List<ProductResponseDto> suggestions(
            @RequestParam
            String query
    ) {
        return service.suggestions(query);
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
            MultipartFile image,

            @RequestPart(
                    value = "additionalImages",
                    required = false
            )
            MultipartFile[] additionalImages

    ) {

        return service.create(
                dto,
                image,
                additionalImages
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
            MultipartFile image,

            @RequestPart(
                    value = "additionalImages",
                    required = false
            )
            MultipartFile[] additionalImages

    ) {

        return service.update(
                id,
                dto,
                image,
                additionalImages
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
