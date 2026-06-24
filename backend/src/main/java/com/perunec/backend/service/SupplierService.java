package com.perunec.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import com.perunec.backend.dto.SupplierCreateRequestDto;
import com.perunec.backend.dto.SupplierResponseDto;
import com.perunec.backend.dto.SupplierUpdateRequestDto;
import com.perunec.backend.entity.Supplier;
import com.perunec.backend.entity.Category;
import com.perunec.backend.repository.SupplierRepository;
import com.perunec.backend.repository.CategoryRepository;

@Service
@Transactional
public class SupplierService {

    private static final int DEFAULT_PAGE_SIZE = 10;

    private final SupplierRepository supplierRepository;
    private final CategoryRepository categoryRepository;

    public SupplierService(
            SupplierRepository supplierRepository,
            CategoryRepository categoryRepository
    ) {
        this.supplierRepository = supplierRepository;
        this.categoryRepository = categoryRepository;
    }

    public List<SupplierResponseDto> findAll() {
        return supplierRepository.findAll(Sort.by("id").ascending())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public Page<SupplierResponseDto> findAll(
            int page
    ) {

        Pageable pageable = PageRequest.of(
                page,
                DEFAULT_PAGE_SIZE,
                Sort.by("id").ascending()
        );

        return supplierRepository
                .findAll(pageable)
                .map(this::toResponse);
    }

    public SupplierResponseDto findById(
            Long id
    ) {

        Supplier supplier = findSupplierById(id);

        return toResponse(supplier);
    }

    public SupplierResponseDto create(
            SupplierCreateRequestDto dto
    ) {

        Supplier supplier = new Supplier();

        applyData(supplier, dto);

        supplier.setActive(true);

        Supplier savedSupplier =
                supplierRepository.save(supplier);

        return toResponse(savedSupplier);
    }

    public SupplierResponseDto update(
            Long id,
            SupplierUpdateRequestDto dto
    ) {

        Supplier supplier = findSupplierById(id);

        applyData(supplier, dto);

        Supplier savedSupplier =
                supplierRepository.save(supplier);

        return toResponse(savedSupplier);
    }

    public SupplierResponseDto deactivate(
            Long id
    ) {

        Supplier supplier = findSupplierById(id);

        supplier.setActive(false);

        Supplier savedSupplier =
                supplierRepository.save(supplier);

        return toResponse(savedSupplier);
    }

    public SupplierResponseDto activate(
            Long id
    ) {

        Supplier supplier = findSupplierById(id);

        supplier.setActive(true);

        Supplier savedSupplier =
                supplierRepository.save(supplier);

        return toResponse(savedSupplier);
    }

    public void delete(
            Long id
    ) {

        Supplier supplier = findSupplierById(id);

        supplier.setActive(false);

        supplierRepository.save(supplier);
    }

    private Supplier findSupplierById(
            Long id
    ) {

        return supplierRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Proveedor no encontrado"
                        )
                );
    }

    private void applyData(
            Supplier supplier,
            SupplierCreateRequestDto dto
    ) {

        supplier.setBusinessName(
                dto.getBusinessName()
        );

        supplier.setTaxId(
                dto.getTaxId()
        );

        supplier.setContactName(
                dto.getContactName()
        );

        supplier.setPhone(
                dto.getPhone()
        );

        supplier.setEmail(
                dto.getEmail()
        );

        supplier.setAddress(
                dto.getAddress()
        );

        if (dto.getCategoryIds() != null && !dto.getCategoryIds().isEmpty()) {
            java.util.List<Category> categories = categoryRepository.findAllById(dto.getCategoryIds());
            supplier.setCategories(new java.util.HashSet<>(categories));
        } else {
            supplier.setCategories(new java.util.HashSet<>());
        }
    }

    private void applyData(
            Supplier supplier,
            SupplierUpdateRequestDto dto
    ) {

        supplier.setBusinessName(
                dto.getBusinessName()
        );

        supplier.setTaxId(
                dto.getTaxId()
        );

        supplier.setContactName(
                dto.getContactName()
        );

        supplier.setPhone(
                dto.getPhone()
        );

        supplier.setEmail(
                dto.getEmail()
        );

        supplier.setAddress(
                dto.getAddress()
        );

        if (dto.getCategoryIds() != null) {
            java.util.List<Category> categories = categoryRepository.findAllById(dto.getCategoryIds());
            supplier.setCategories(new java.util.HashSet<>(categories));
        } else {
            supplier.setCategories(new java.util.HashSet<>());
        }
    }

    private SupplierResponseDto toResponse(
            Supplier supplier
    ) {
        java.util.List<Long> categoryIds = supplier.getCategories() != null
                ? supplier.getCategories().stream().map(Category::getId).collect(Collectors.toList())
                : new java.util.ArrayList<>();

        return new SupplierResponseDto(
                supplier.getId(),
                supplier.getBusinessName(),
                supplier.getTaxId(),
                supplier.getContactName(),
                supplier.getPhone(),
                supplier.getEmail(),
                supplier.getAddress(),
                supplier.getActive(),
                supplier.getCreatedAt(),
                supplier.getUpdatedAt(),
                categoryIds
        );
    }
}
