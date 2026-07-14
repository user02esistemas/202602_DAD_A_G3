package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class CartResponseItemDto {

    private Long productId;
    private String name;
    private String brandName;
    private String imageUrl;
    private BigDecimal unitPrice;
    private Integer stock;
    private Integer quantity;
    private BigDecimal amount;
    private List<String> badges;
    private Boolean freeShipping;
    private BigDecimal shippingCost;

    public CartResponseItemDto(
            Long productId,
            String name,
            String brandName,
            String imageUrl,
            BigDecimal unitPrice,
            Integer stock,
            Integer quantity,
            BigDecimal amount,
            List<String> badges,
            Boolean freeShipping,
            BigDecimal shippingCost
    ) {
        this.productId = productId;
        this.name = name;
        this.brandName = brandName;
        this.imageUrl = imageUrl;
        this.unitPrice = unitPrice;
        this.stock = stock;
        this.quantity = quantity;
        this.amount = amount;
        this.badges = badges;
        this.freeShipping = freeShipping;
        this.shippingCost = shippingCost;
    }

    public Long getProductId() {
        return productId;
    }

    public String getName() {
        return name;
    }

    public String getBrandName() {
        return brandName;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public Integer getStock() {
        return stock;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public List<String> getBadges() {
        return badges;
    }

    public Boolean getFreeShipping() {
        return freeShipping;
    }

    public BigDecimal getShippingCost() {
        return shippingCost;
    }
}
