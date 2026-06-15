package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class ProductResponseDto {

    private Long id;
    private String name;
    private String description;
    private String sku;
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

    public ProductResponseDto(
            Long id,
            String name,
            String description,
            String sku,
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
            Integer discountPercent
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.sku = sku;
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
}
