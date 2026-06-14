package com.perunec.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;
import com.perunec.backend.dto.BrandCreateRequestDto;
import com.perunec.backend.dto.BrandResponseDto;
import com.perunec.backend.dto.BrandUpdateRequestDto;
import com.perunec.backend.entity.Brand;
import com.perunec.backend.repository.BrandRepository;

@Service
public class BrandService {

    private static final int DEFAULT_PAGE_SIZE = 10;

    private final BrandRepository brandRepository;

    public BrandService(
            BrandRepository brandRepository
    ) {
        this.brandRepository = brandRepository;
    }

    public List<BrandResponseDto> findAll() {
        return brandRepository.findAll(Sort.by("id").ascending())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public Page<BrandResponseDto> findAll(
            int page
    ) {

        Pageable pageable = PageRequest.of(
                page,
                DEFAULT_PAGE_SIZE,
                Sort.by("id").ascending()
        );

        return brandRepository
                .findAll(pageable)
                .map(this::toResponse);
    }

    public BrandResponseDto findById(
            Long id
    ) {

        Brand brand = findBrandById(id);

        return toResponse(brand);
    }

    public BrandResponseDto create(
            BrandCreateRequestDto dto
    ) {

        String name = normalizeName(
                dto.getName()
        );

        if (
                brandRepository.existsByNameIgnoreCase(name)
        ) {
            throw new RuntimeException(
                    "La marca ya existe"
            );
        }

        Brand brand = new Brand();

        brand.setName(name);
        brand.setActive(true);

        Brand savedBrand =
                brandRepository.save(brand);

        return toResponse(savedBrand);
    }

    public BrandResponseDto update(
            Long id,
            BrandUpdateRequestDto dto
    ) {

        Brand brand = findBrandById(id);

        String name = normalizeName(
                dto.getName()
        );

        brandRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new RuntimeException(
                            "La marca ya existe"
                    );
                });

        brand.setName(name);

        Brand savedBrand =
                brandRepository.save(brand);

        return toResponse(savedBrand);
    }

    public BrandResponseDto deactivate(
            Long id
    ) {

        Brand brand = findBrandById(id);

        brand.setActive(false);

        Brand savedBrand =
                brandRepository.save(brand);

        return toResponse(savedBrand);
    }

    public BrandResponseDto activate(
            Long id
    ) {

        Brand brand = findBrandById(id);

        brand.setActive(true);

        Brand savedBrand =
                brandRepository.save(brand);

        return toResponse(savedBrand);
    }

    public void delete(
            Long id
    ) {

        Brand brand = findBrandById(id);

        brand.setActive(false);

        brandRepository.save(brand);
    }

    private Brand findBrandById(
            Long id
    ) {

        return brandRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Marca no encontrada"
                        )
                );
    }

    private String normalizeName(
            String name
    ) {

        return name.trim();
    }

    private BrandResponseDto toResponse(
            Brand brand
    ) {

        return new BrandResponseDto(
                brand.getId(),
                brand.getName(),
                brand.getActive(),
                brand.getCreatedAt(),
                brand.getUpdatedAt()
        );
    }
}
