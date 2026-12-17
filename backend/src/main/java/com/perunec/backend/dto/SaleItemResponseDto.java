package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class SaleItemResponseDto {

    private Long productId;
    private String productName;
    private Integer quantity;
    private BigDecimal unitPrice;
    private BigDecimal amount;
    private String sku;
    private String brandName;
    private String imageUrl;
    private String description;
    private Boolean requiresSerial;
    private List<String> serialNumbers;

    public SaleItemResponseDto(
            Long productId,
            String productName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
            String sku,
            String brandName,
            String imageUrl,
            String description,
            Boolean requiresSerial,
            List<String> serialNumbers
    ) {
        this.productId = productId;
        this.productName = productName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.amount = amount;
        this.sku = sku;
        this.brandName = brandName;
        this.imageUrl = imageUrl;
        this.description = description;
        this.requiresSerial = requiresSerial;
        this.serialNumbers = serialNumbers != null ? serialNumbers : List.of();
    }

    // Constructor completo anterior
    public SaleItemResponseDto(
            Long productId,
            String productName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
            String sku,
            String brandName,
            String imageUrl,
            String description
    ) {
        this(productId, productName, quantity, unitPrice, amount, sku, brandName, imageUrl, description, false, List.of());
    }

    // Sobrecarga de constructor original para retrocompatibilidad
    public SaleItemResponseDto(
            Long productId,
            String productName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal amount
    ) {
        this(productId, productName, quantity, unitPrice, amount, null, null, null, null, false, List.of());
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getSku() {
        return sku;
    }

    public String getBrandName() {
        return brandName;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getDescription() {
        return description;
    }

    public Boolean getRequiresSerial() {
        return requiresSerial;
    }

    public List<String> getSerialNumbers() {
        return serialNumbers;
    }
}
