package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Public catalog representation. It preserves the existing client contract without exposing costPrice. */
public record PublicProductResponseDto(
        Long id,
        String name,
        String description,
        String sku,
        String factoryCode,
        String imageUrl,
        BigDecimal salePrice,
        Integer stock,
        Integer minimumStock,
        Long categoryId,
        String categoryName,
        Long brandId,
        String brandName,
        Long supplierId,
        String supplierName,
        Boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<String> badges,
        BigDecimal regularPrice,
        Integer discountPercent,
        Boolean freeShipping,
        BigDecimal shippingCost,
        Boolean requiresSerial,
        List<ProductResponseDto.ProductImageDto> images) {

    public static PublicProductResponseDto from(ProductResponseDto product) {
        return new PublicProductResponseDto(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getSku(),
                product.getFactoryCode(),
                product.getImageUrl(),
                product.getSalePrice(),
                product.getStock(),
                product.getMinimumStock(),
                product.getCategoryId(),
                product.getCategoryName(),
                product.getBrandId(),
                product.getBrandName(),
                product.getSupplierId(),
                product.getSupplierName(),
                product.getActive(),
                product.getCreatedAt(),
                product.getUpdatedAt(),
                product.getBadges(),
                product.getRegularPrice(),
                product.getDiscountPercent(),
                product.getFreeShipping(),
                product.getShippingCost(),
                product.getRequiresSerial(),
                product.getImages());
    }
}
