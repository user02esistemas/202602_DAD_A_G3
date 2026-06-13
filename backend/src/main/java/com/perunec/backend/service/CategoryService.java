package com.perunec.backend.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.perunec.backend.dto.CategoryCreateRequestDto;
import com.perunec.backend.dto.CategoryResponseDto;
import com.perunec.backend.dto.CategoryUpdateRequestDto;
import com.perunec.backend.entity.Category;
import com.perunec.backend.repository.CategoryRepository;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(
            CategoryRepository categoryRepository
    ) {
        this.categoryRepository = categoryRepository;
    }

    public List<CategoryResponseDto> findAll() {

        return categoryRepository
                .findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public CategoryResponseDto findById(
            Long id
    ) {

        Category category = findCategoryById(id);

        return toResponse(category);
    }

    public CategoryResponseDto create(
            CategoryCreateRequestDto dto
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

        Category savedCategory =
                categoryRepository.save(category);

        return toResponse(savedCategory);
    }

    public CategoryResponseDto update(
            Long id,
            CategoryUpdateRequestDto dto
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

        return new CategoryResponseDto(
                category.getId(),
                category.getName(),
                category.getActive(),
                category.getCreatedAt(),
                category.getUpdatedAt()
        );
    }
}
