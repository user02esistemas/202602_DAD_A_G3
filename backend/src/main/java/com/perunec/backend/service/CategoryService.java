package com.perunec.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import com.perunec.backend.dto.CategoryCreateRequestDto;
import com.perunec.backend.dto.CategoryResponseDto;
import com.perunec.backend.dto.CategoryUpdateRequestDto;
import com.perunec.backend.entity.Category;
import com.perunec.backend.entity.Brand;
import com.perunec.backend.repository.CategoryRepository;
import com.perunec.backend.repository.BrandRepository;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class CategoryService {

    private static final int DEFAULT_PAGE_SIZE = 10;

    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final FileStorageService fileStorageService;

    public CategoryService(
            CategoryRepository categoryRepository,
            BrandRepository brandRepository,
            FileStorageService fileStorageService
    ) {
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.fileStorageService = fileStorageService;
    }

    public List<CategoryResponseDto> findAll() {
        return categoryRepository.findAll(Sort.by("id").ascending())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public Page<CategoryResponseDto> findAll(
            int page
    ) {

        Pageable pageable = PageRequest.of(
                page,
                DEFAULT_PAGE_SIZE,
                Sort.by("id").ascending()
        );

        return categoryRepository
                .findAll(pageable)
                .map(this::toResponse);
    }

    public CategoryResponseDto findById(
            Long id
    ) {

        Category category = findCategoryById(id);

        return toResponse(category);
    }

    public CategoryResponseDto create(
            CategoryCreateRequestDto dto,
            MultipartFile image
    ) {

        String name = normalizeName(
                dto.getName()
        );

        if (
                categoryRepository.existsByNameIgnoreCase(name)
        ) {
            throw new RuntimeException(
                    "La categoria ya existe"
            );
        }

        Category category = new Category();

        category.setName(name);
        category.setActive(true);

        if (image != null && !image.isEmpty()) {
            String imageUrl = fileStorageService.saveFile(image);
            category.setImageUrl(imageUrl);
        }

        if (dto.getBrandIds() != null && !dto.getBrandIds().isEmpty()) {
            java.util.List<Brand> brands = brandRepository.findAllById(dto.getBrandIds());
            category.setBrands(new java.util.HashSet<>(brands));
        }

        Category savedCategory =
                categoryRepository.save(category);

        return toResponse(savedCategory);
    }

    public CategoryResponseDto update(
            Long id,
            CategoryUpdateRequestDto dto,
            MultipartFile image
    ) {

        Category category = findCategoryById(id);

        String name = normalizeName(
                dto.getName()
        );

        categoryRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new RuntimeException(
                            "La categoria ya existe"
                    );
                });

        category.setName(name);

        if (image != null && !image.isEmpty()) {
            String imageUrl = fileStorageService.saveFile(image);
            category.setImageUrl(imageUrl);
        }

        if (dto.getBrandIds() != null) {
            java.util.List<Brand> brands = brandRepository.findAllById(dto.getBrandIds());
            category.setBrands(new java.util.HashSet<>(brands));
        } else {
            category.setBrands(new java.util.HashSet<>());
        }

        Category savedCategory =
                categoryRepository.save(category);

        return toResponse(savedCategory);
    }

    public CategoryResponseDto deactivate(
            Long id
    ) {

        Category category = findCategoryById(id);

        category.setActive(false);

        Category savedCategory =
                categoryRepository.save(category);

        return toResponse(savedCategory);
    }

    public CategoryResponseDto activate(
            Long id
    ) {

        Category category = findCategoryById(id);

        category.setActive(true);

        Category savedCategory =
                categoryRepository.save(category);

        return toResponse(savedCategory);
    }

    public void delete(
            Long id
    ) {

        Category category = findCategoryById(id);

        category.setActive(false);

        categoryRepository.save(category);
    }

    private Category findCategoryById(
            Long id
    ) {

        return categoryRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Categoria no encontrada"
                        )
                );
    }

    private String normalizeName(
            String name
    ) {

        return name.trim();
    }

    private CategoryResponseDto toResponse(
            Category category
    ) {
        java.util.List<Long> brandIds = category.getBrands() != null
                ? category.getBrands().stream().map(Brand::getId).collect(Collectors.toList())
                : new java.util.ArrayList<>();

        return new CategoryResponseDto(
                category.getId(),
                category.getName(),
                category.getActive(),
                category.getCreatedAt(),
                category.getUpdatedAt(),
                brandIds,
                category.getImageUrl()
        );
    }
}