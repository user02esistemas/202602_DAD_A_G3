package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class ProductResponseDto {

    private Long id;
    private String name;
    private String description;
    private String sku;
    private String factoryCode;
    private String imageUrl;
    private BigDecimal salePrice;
    private BigDecimal costPrice;
    private Integer stock;
    private Integer minimumStock;
    private Long categoryId;
    private String categoryName;
    private Long brandId;
    private String brandName;
    private Long supplierId;
    private String supplierName;
    private Boolean active;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<String> badges;
    private BigDecimal regularPrice;
    private Integer discountPercent;
    private Boolean freeShipping;
    private java.math.BigDecimal shippingCost;
    private Boolean requiresSerial;
    private List<ProductImageDto> images;

    public ProductResponseDto(
            Long id,
            String name,
            String description,
            String sku,
            String factoryCode,
            String imageUrl,
            BigDecimal salePrice,
            BigDecimal costPrice,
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
            java.math.BigDecimal shippingCost,
            List<ProductImageDto> images
    ) {
        this(id, name, description, sku, factoryCode, imageUrl, salePrice, costPrice, stock, minimumStock,
                categoryId, categoryName, brandId, brandName, supplierId, supplierName, active, createdAt, updatedAt,
                badges, regularPrice, discountPercent, freeShipping, shippingCost, false, images);
    }

    public ProductResponseDto(
            Long id,
            String name,
            String description,
            String sku,
            String factoryCode,
            String imageUrl,
            BigDecimal salePrice,
            BigDecimal costPrice,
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
            java.math.BigDecimal shippingCost,
            Boolean requiresSerial,
            List<ProductImageDto> images
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.sku = sku;
        this.factoryCode = factoryCode;
        this.imageUrl = imageUrl;
        this.salePrice = salePrice;
        this.costPrice = costPrice;
        this.stock = stock;
        this.minimumStock = minimumStock;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.brandId = brandId;
        this.brandName = brandName;
        this.supplierId = supplierId;
        this.supplierName = supplierName;
        this.active = active;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.badges = badges;
        this.regularPrice = regularPrice;
        this.discountPercent = discountPercent;
        this.freeShipping = freeShipping;
        this.shippingCost = shippingCost;
        this.requiresSerial = requiresSerial;
        this.images = images;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getSku() {
        return sku;
    }

    public String getFactoryCode() {
        return factoryCode;
    }

    public BigDecimal getSalePrice() {
        return salePrice;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public BigDecimal getCostPrice() {
        return costPrice;
    }

    public Integer getStock() {
        return stock;
    }

    public Integer getMinimumStock() {
        return minimumStock;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public Long getBrandId() {
        return brandId;
    }

    public String getBrandName() {
        return brandName;
    }

    public Long getSupplierId() {
        return supplierId;
    }

    public String getSupplierName() {
        return supplierName;
    }

    public Boolean getActive() {
        return active;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public List<String> getBadges() {
        return badges;
    }

    public BigDecimal getRegularPrice() {
        return regularPrice;
    }

    public Integer getDiscountPercent() {
        return discountPercent;
    }

    public Boolean getFreeShipping() {
        return freeShipping;
    }

    public void setFreeShipping(Boolean freeShipping) {
        this.freeShipping = freeShipping;
    }

    public java.math.BigDecimal getShippingCost() {
        return shippingCost;
    }

    public void setShippingCost(java.math.BigDecimal shippingCost) {
        this.shippingCost = shippingCost;
    }

    public Boolean getRequiresSerial() {
        return requiresSerial;
    }

    public void setRequiresSerial(Boolean requiresSerial) {
        this.requiresSerial = requiresSerial;
    }

    public List<ProductImageDto> getImages() {
        return images;
    }

    public static class ProductImageDto {
        private Long id;
        private String imageUrl;
        private Boolean isPrimary;

        public ProductImageDto(Long id, String imageUrl, Boolean isPrimary) {
            this.id = id;
            this.imageUrl = imageUrl;
            this.isPrimary = isPrimary;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getImageUrl() {
            return imageUrl;
        }

        public void setImageUrl(String imageUrl) {
            this.imageUrl = imageUrl;
        }

        public Boolean getIsPrimary() {
            return isPrimary;
        }

        public void setIsPrimary(Boolean isPrimary) {
            this.isPrimary = isPrimary;
        }
    }
}
