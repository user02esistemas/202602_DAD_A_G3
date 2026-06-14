package com.perunec.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import com.perunec.backend.dto.ProductCreateRequestDto;
import com.perunec.backend.dto.ProductResponseDto;
import com.perunec.backend.dto.ProductUpdateRequestDto;
import com.perunec.backend.entity.Brand;
import com.perunec.backend.entity.Category;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.ProductImage;
import com.perunec.backend.entity.Supplier;
import com.perunec.backend.repository.BrandRepository;
import com.perunec.backend.repository.CategoryRepository;
import com.perunec.backend.repository.ProductImageRepository;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.SupplierRepository;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class ProductService {

	private static final int DEFAULT_PAGE_SIZE = 10;

	private final ProductRepository productRepository;
	private final ProductImageRepository productImageRepository;
	private final CategoryRepository categoryRepository;
	private final BrandRepository brandRepository;
	private final SupplierRepository supplierRepository;
	private final FileStorageService fileStorageService;

	public ProductService(
			ProductRepository productRepository,
			ProductImageRepository productImageRepository,
			CategoryRepository categoryRepository,
			BrandRepository brandRepository,
			SupplierRepository supplierRepository,
			FileStorageService fileStorageService) {
		this.productRepository = productRepository;
		this.productImageRepository = productImageRepository;
		this.categoryRepository = categoryRepository;
		this.brandRepository = brandRepository;
		this.supplierRepository = supplierRepository;
		this.fileStorageService = fileStorageService;
	}

	public List<ProductResponseDto> findAll() {
		return productRepository.findAll(Sort.by("id").ascending())
				.stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public Page<ProductResponseDto> findAll(
			int page
	) {

		Pageable pageable = PageRequest.of(
				page,
				DEFAULT_PAGE_SIZE,
				Sort.by("id").ascending()
		);

		return productRepository
				.findAll(pageable)
				.map(this::toResponse);
	}

        public ProductResponseDto findById(
                        Long id) {

                Product product = findProductById(id);

                return toResponse(product);
        }

        public ProductResponseDto create(
                        ProductCreateRequestDto dto,
                        MultipartFile image) {

                if (productRepository.existsBySku(
                                dto.getSku())) {
                        throw new RuntimeException(
                                        "El SKU ya existe");
                }

                Product product = new Product();

                product.setName(
                                dto.getName());

                product.setDescription(
                                dto.getDescription());

                product.setSku(
                                dto.getSku());

                product.setSalePrice(
                                dto.getSalePrice());

                product.setCostPrice(
                                dto.getCostPrice());

                product.setStock(
                                dto.getStock());

                product.setMinimumStock(
                                dto.getMinimumStock());

                product.setCategory(
                                findCategoryById(
                                                dto.getCategoryId()));

                product.setBrand(
                                findBrandById(
                                                dto.getBrandId()));

                if (dto.getSupplierId() != null) {
                        product.setSupplier(
                                        findSupplierById(
                                                        dto.getSupplierId()));
                }

                product.setActive(true);

                Product savedProduct = productRepository.save(product);

                if (image != null
                                && !image.isEmpty()) {

                        String imageUrl = fileStorageService.saveFile(
                                        image);

                        ProductImage productImage = new ProductImage();

                        productImage.setProduct(
                                        savedProduct);

                        productImage.setImageUrl(
                                        imageUrl);

                        productImage.setIsPrimary(
                                        true);

                        productImageRepository.save(
                                        productImage);
                }

                return toResponse(savedProduct);
        }

        public ProductResponseDto update(
                        Long id,
                        ProductUpdateRequestDto dto,
                        MultipartFile image) {

                Product product = findProductById(id);

                productRepository.findBySku(dto.getSku())
                                .filter(existing -> !existing.getId().equals(id))
                                .ifPresent(existing -> {
                                        throw new RuntimeException(
                                                        "El SKU ya existe");
                                });

                product.setName(
                                dto.getName());

                product.setDescription(
                                dto.getDescription());

                product.setSku(
                                dto.getSku());

                product.setSalePrice(
                                dto.getSalePrice());

                product.setCostPrice(
                                dto.getCostPrice());

                product.setStock(
                                dto.getStock());

                product.setMinimumStock(
                                dto.getMinimumStock());

                product.setCategory(
                                findCategoryById(
                                                dto.getCategoryId()));

                product.setBrand(
                                findBrandById(
                                                dto.getBrandId()));

                if (dto.getSupplierId() != null) {
                        product.setSupplier(
                                        findSupplierById(
                                                        dto.getSupplierId()));
                } else {
                        product.setSupplier(null);
                }

                Product savedProduct = productRepository.save(product);

                if (image != null
                                && !image.isEmpty()) {

                        productImageRepository
                                        .findByProductIdAndIsPrimaryTrue(
                                                        savedProduct.getId())
                                        .ifPresent(
                                                        productImageRepository::delete);

                        String imageUrl = fileStorageService.saveFile(
                                        image);

                        ProductImage productImage = new ProductImage();

                        productImage.setProduct(
                                        savedProduct);

                        productImage.setImageUrl(
                                        imageUrl);

                        productImage.setIsPrimary(
                                        true);

                        productImageRepository.save(
                                        productImage);
                }

                return toResponse(savedProduct);
        }

        public ProductResponseDto deactivate(
                        Long id) {

                Product product = findProductById(id);

                product.setActive(false);

                Product savedProduct = productRepository.save(product);

                return toResponse(savedProduct);
        }

        public ProductResponseDto activate(
                        Long id) {

                Product product = findProductById(id);

                product.setActive(true);

                Product savedProduct = productRepository.save(product);

                return toResponse(savedProduct);
        }

        public void delete(
                        Long id) {

                Product product = findProductById(id);

                product.setActive(false);

                productRepository.save(product);
        }

        private Product findProductById(
                        Long id) {

                return productRepository
                                .findById(id)
                                .orElseThrow(
                                                () -> new RuntimeException(
                                                                "Producto no encontrado"));
        }

        private Category findCategoryById(
                        Long categoryId) {

                return categoryRepository
                                .findById(categoryId)
                                .orElseThrow(
                                                () -> new RuntimeException(
                                                                "Categoria no encontrada"));
        }

        private Brand findBrandById(
                        Long brandId) {

                return brandRepository
                                .findById(brandId)
                                .orElseThrow(
                                                () -> new RuntimeException(
                                                                "Marca no encontrada"));
        }

        private Supplier findSupplierById(
                        Long supplierId) {

                return supplierRepository
                                .findById(supplierId)
                                .orElseThrow(
                                                () -> new RuntimeException(
                                                                "Proveedor no encontrado"));
        }

        private ProductResponseDto toResponse(
                        Product product) {

                Long supplierId = null;
                String supplierName = null;
                if (product.getSupplier() != null) {
                        supplierId = product.getSupplier().getId();
                        supplierName = product.getSupplier().getBusinessName();
                }

                String imageUrl = productImageRepository
                                .findByProductIdAndIsPrimaryTrue(
                                                product.getId())
                                .map(ProductImage::getImageUrl)
                                .orElse(null);

                return new ProductResponseDto(
                                product.getId(),
                                product.getName(),
                                product.getDescription(),
                                product.getSku(),
                                imageUrl,
                                product.getSalePrice(),
                                product.getCostPrice(),
                                product.getStock(),
                                product.getMinimumStock(),
                                product.getCategory().getId(),
                                product.getCategory().getName(),
                                product.getBrand().getId(),
                                product.getBrand().getName(),
                                supplierId,
                                supplierName,
                                product.getActive(),
                                product.getCreatedAt(),
                                product.getUpdatedAt());
        }

}
