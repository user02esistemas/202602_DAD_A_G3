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
import com.perunec.backend.dto.PublicProductResponseDto;
import com.perunec.backend.dto.ProductUpdateRequestDto;
import com.perunec.backend.entity.Brand;
import com.perunec.backend.entity.Category;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.ProductImage;
import com.perunec.backend.entity.ProductUnit;
import com.perunec.backend.entity.Supplier;
import com.perunec.backend.repository.BrandRepository;
import com.perunec.backend.repository.CategoryRepository;
import com.perunec.backend.repository.ProductImageRepository;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.ProductUnitRepository;
import com.perunec.backend.repository.SupplierRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class ProductService {

	private static final int DEFAULT_PAGE_SIZE = 10;

	private final ProductRepository productRepository;
	private final ProductImageRepository productImageRepository;
	private final ProductUnitRepository productUnitRepository;
	private final CategoryRepository categoryRepository;
	private final BrandRepository brandRepository;
	private final SupplierRepository supplierRepository;
	private final FileStorageService fileStorageService;
	private final SimpMessagingTemplate messagingTemplate;

	public ProductService(
			ProductRepository productRepository,
			ProductImageRepository productImageRepository,
			ProductUnitRepository productUnitRepository,
			CategoryRepository categoryRepository,
			BrandRepository brandRepository,
			SupplierRepository supplierRepository,
			FileStorageService fileStorageService,
			SimpMessagingTemplate messagingTemplate) {
		this.productRepository = productRepository;
		this.productImageRepository = productImageRepository;
		this.productUnitRepository = productUnitRepository;
		this.categoryRepository = categoryRepository;
		this.brandRepository = brandRepository;
		this.supplierRepository = supplierRepository;
		this.fileStorageService = fileStorageService;
		this.messagingTemplate = messagingTemplate;
	}

	public List<ProductResponseDto> findAll() {
		return productRepository.findAll(Sort.by("id").ascending())
				.stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public List<ProductResponseDto> findPublic(String query) {
		List<Product> products = query == null || query.isBlank()
				? productRepository.findByActiveTrueOrderByIdAsc()
				: productRepository.searchPublic(query.trim());

		return products.stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public List<PublicProductResponseDto> findPublicCatalog(String query) {
		return findPublic(query).stream()
				.map(PublicProductResponseDto::from)
				.toList();
	}

	public PublicProductResponseDto findPublicById(Long id) {
		Product product = productRepository.findByIdAndActiveTrue(id)
				.orElseThrow(() -> new RuntimeException("Producto no encontrado"));
		return PublicProductResponseDto.from(toResponse(product));
	}

	public List<PublicProductResponseDto> suggestions(String query) {
		if (query == null || query.trim().length() < 3) {
			return List.of();
		}

		return productRepository.searchPublic(query.trim())
				.stream()
				.limit(5)
				.map(this::toResponse)
				.map(PublicProductResponseDto::from)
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
                        MultipartFile image,
                        MultipartFile[] additionalImages) {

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

                product.setFactoryCode(
                                dto.getFactoryCode());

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
                product.setDiscountPercent(dto.getDiscountPercent() != null ? dto.getDiscountPercent() : 0);
                product.setFreeShipping(dto.getFreeShipping() != null ? dto.getFreeShipping() : false);
                java.math.BigDecimal sc = dto.getShippingCost() != null ? dto.getShippingCost() : java.math.BigDecimal.ZERO;
                product.setShippingCost(Boolean.TRUE.equals(dto.getFreeShipping()) ? java.math.BigDecimal.ZERO : sc);
                product.setRequiresSerial(dto.getRequiresSerial() != null ? dto.getRequiresSerial() : true);

                Product savedProduct = productRepository.save(product);

                if (dto.getInitialSerialNumbers() != null && !dto.getInitialSerialNumbers().isEmpty()) {
                        List<String> cleanedSerials = ProductUnitService.validateUniqueBatch(dto.getInitialSerialNumbers());
                        if (savedProduct.getStock() != null && cleanedSerials.size() > savedProduct.getStock()) {
                                throw new IllegalArgumentException(
                                                "Las series iniciales (" + cleanedSerials.size() + ") no pueden superar al stock inicial (" + savedProduct.getStock() + ").");
                        }
                        for (String sn : cleanedSerials) {
                                productUnitRepository.findBySerialNumberIgnoreCase(sn).ifPresent(existing -> {
                                        throw new IllegalArgumentException("El número de serie " + sn + " ya está registrado.");
                                });
                                ProductUnit unit = new ProductUnit();
                                unit.setProduct(savedProduct);
                                unit.setSerialNumber(sn);
                                unit.setStatus("DISPONIBLE");
                                unit.setNotes("Registro inicial al crear producto");
                                productUnitRepository.save(unit);
                        }
                }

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

                if (additionalImages != null && additionalImages.length > 0) {
                        for (MultipartFile addImg : additionalImages) {
                                if (addImg != null && !addImg.isEmpty()) {
                                        String addUrl = fileStorageService.saveFile(addImg);
                                        ProductImage productImage = new ProductImage();
                                        productImage.setProduct(savedProduct);
                                        productImage.setImageUrl(addUrl);
                                        productImage.setIsPrimary(false);
                                        productImageRepository.save(productImage);
                                }
                        }
                }

				publishStock(savedProduct);
                return toResponse(savedProduct);
        }

         public ProductResponseDto update(
                        Long id,
                        ProductUpdateRequestDto dto,
                        MultipartFile image,
                        MultipartFile[] additionalImages) {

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

                product.setFactoryCode(
                                dto.getFactoryCode());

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

                product.setDiscountPercent(dto.getDiscountPercent() != null ? dto.getDiscountPercent() : 0);
                product.setFreeShipping(dto.getFreeShipping() != null ? dto.getFreeShipping() : false);
                java.math.BigDecimal sc2 = dto.getShippingCost() != null ? dto.getShippingCost() : java.math.BigDecimal.ZERO;
                product.setShippingCost(Boolean.TRUE.equals(dto.getFreeShipping()) ? java.math.BigDecimal.ZERO : sc2);
                product.setRequiresSerial(dto.getRequiresSerial() != null ? dto.getRequiresSerial() : true);

                Product savedProduct = productRepository.save(product);

                // Procesar eliminación de imágenes secundarias
                if (dto.getDeleteImageIds() != null && !dto.getDeleteImageIds().isEmpty()) {
                        for (Long imageId : dto.getDeleteImageIds()) {
                                productImageRepository.findById(imageId).ifPresent(img -> {
                                        if (img.getProduct().getId().equals(savedProduct.getId())) {
                                                productImageRepository.delete(img);
                                        }
                                });
                        }
                }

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

                if (additionalImages != null && additionalImages.length > 0) {
                        for (MultipartFile addImg : additionalImages) {
                                if (addImg != null && !addImg.isEmpty()) {
                                        String addUrl = fileStorageService.saveFile(addImg);
                                        ProductImage productImage = new ProductImage();
                                        productImage.setProduct(savedProduct);
                                        productImage.setImageUrl(addUrl);
                                        productImage.setIsPrimary(false);
                                        productImageRepository.save(productImage);
                                }
                        }
                }

				publishStock(savedProduct);
                return toResponse(savedProduct);
        }

        public ProductResponseDto deactivate(
                        Long id) {

                Product product = findProductById(id);

                product.setActive(false);

                Product savedProduct = productRepository.save(product);

				publishStock(savedProduct);
                return toResponse(savedProduct);
        }

        public ProductResponseDto activate(
                        Long id) {

                Product product = findProductById(id);

                product.setActive(true);

                Product savedProduct = productRepository.save(product);

				publishStock(savedProduct);
                return toResponse(savedProduct);
        }

        public void delete(
                        Long id) {

                Product product = findProductById(id);

                product.setActive(false);

                Product savedProduct = productRepository.save(product);
				publishStock(savedProduct);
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

                List<ProductImage> allImages = productImageRepository
                                .findByProductId(product.getId());

                String imageUrl = allImages.stream()
                                .filter(ProductImage::getIsPrimary)
                                .map(ProductImage::getImageUrl)
                                .findFirst()
                                .orElse(null);

                List<ProductResponseDto.ProductImageDto> imageDtos = allImages.stream()
                                .map(img -> new ProductResponseDto.ProductImageDto(
                                                img.getId(),
                                                img.getImageUrl(),
                                                img.getIsPrimary()
                                ))
                                .collect(Collectors.toList());

				List<String> badges = buildBadges(product);
				java.math.BigDecimal regularPrice = product.getSalePrice();
				java.math.BigDecimal salePrice = product.getEffectiveSalePrice();

                return new ProductResponseDto(
                                product.getId(),
                                product.getName(),
                                product.getDescription(),
                                product.getSku(),
                                product.getFactoryCode(),
                                imageUrl,
                                salePrice,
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
                                product.getUpdatedAt(),
								badges,
								regularPrice,
								product.getDiscountPercent() != null ? product.getDiscountPercent() : 0,
								product.getFreeShipping() != null ? product.getFreeShipping() : false,
								product.getShippingCost() != null ? product.getShippingCost() : java.math.BigDecimal.ZERO,
								Boolean.TRUE.equals(product.getRequiresSerial()),
								imageDtos);
        }

		public void publishStock(Product product) {
			messagingTemplate.convertAndSend(
					"/topic/product-stock",
					new StockUpdateMessage(product.getId(), product.getStock())
			);
		}

		private List<String> buildBadges(Product product) {
			java.util.ArrayList<String> badges = new java.util.ArrayList<>();
			if (product.getDiscountPercent() != null && product.getDiscountPercent() > 0) {
				badges.add("-" + product.getDiscountPercent() + "%");
			}
			if (Boolean.TRUE.equals(product.getFreeShipping())) {
				badges.add("Envio gratis");
			}
			if (product.getStock() <= product.getMinimumStock()) {
				badges.add("Stock limitado");
			}
			if (product.getId() != null && product.getId() % 3 == 0) {
				badges.add("Mas vendido");
			}
			return badges;
		}

		public record StockUpdateMessage(Long productId, Integer stock) {
		}

}
