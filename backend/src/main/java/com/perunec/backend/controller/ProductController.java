package com.perunec.backend.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

import com.perunec.backend.dto.ProductCreateRequestDto;
import com.perunec.backend.dto.ProductResponseDto;
import com.perunec.backend.dto.PublicProductResponseDto;
import com.perunec.backend.dto.ProductUpdateRequestDto;
import com.perunec.backend.service.ProductService;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;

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
    public List<PublicProductResponseDto> getPublicCatalog(
            @RequestParam(required = false) String buscar) {
        return service.findPublicCatalog(buscar);
    }

    @GetMapping(params = "page")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO', 'ALMACENERO')")
    public Page<ProductResponseDto> getInternalPage(@RequestParam int page) {
        return service.findAll(page);
    }

    @GetMapping("/internal")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO', 'ALMACENERO')")
    public List<ProductResponseDto> getInternalCatalog() {
        return service.findAll();
    }

    @GetMapping("/public")
    public List<PublicProductResponseDto> publicProducts(
            @RequestParam(required = false)
            String buscar
    ) {
        return service.findPublicCatalog(buscar);
    }

    @GetMapping("/sugerencias")
    public List<PublicProductResponseDto> suggestions(
            @RequestParam
            String query
    ) {
        return service.suggestions(query);
    }

    @GetMapping("/{id}")
    public PublicProductResponseDto getPublicById(@PathVariable Long id) {
        return service.findPublicById(id);
    }

    @GetMapping("/internal/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO', 'ALMACENERO')")
    public ProductResponseDto getInternalById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping(
            consumes = "multipart/form-data"
    )
    @PreAuthorize("hasRole('ADMINISTRADOR')")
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
    @PreAuthorize("hasRole('ADMINISTRADOR')")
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
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ProductResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);

    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ProductResponseDto activate(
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
