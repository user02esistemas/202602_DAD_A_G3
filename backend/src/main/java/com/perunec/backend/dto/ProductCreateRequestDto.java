package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class ProductCreateRequestDto {

    @NotBlank(
            message = "El nombre es obligatorio"
    )
    @Size(
            max = 150,
            message = "El nombre no debe superar los 150 caracteres"
    )
    private String name;

    @Size(
            max = 10000,
            message = "La descripcion no debe superar los 10000 caracteres"
    )
    private String description;

    @NotBlank(
            message = "El SKU es obligatorio"
    )
    @Size(
            max = 50,
            message = "El SKU no debe superar los 50 caracteres"
    )
    private String sku;

    private String factoryCode;

    @NotNull(
            message = "El precio de venta es obligatorio"
    )
    @DecimalMin(
            value = "0.00",
            inclusive = false,
            message = "El precio de venta debe ser mayor a 0"
    )
    private BigDecimal salePrice;

    @NotNull(
            message = "El precio de costo es obligatorio"
    )
    @DecimalMin(
            value = "0.00",
            inclusive = false,
            message = "El precio de costo debe ser mayor a 0"
    )
    private BigDecimal costPrice;

    @NotNull(
            message = "El stock es obligatorio"
    )
    @Min(
            value = 0,
            message = "El stock no puede ser negativo"
    )
    private Integer stock;

    @NotNull(
            message = "El stock minimo es obligatorio"
    )
    @Min(
            value = 0,
            message = "El stock minimo no puede ser negativo"
    )
    private Integer minimumStock;

    @NotNull(
            message = "La categoria es obligatoria"
    )
    private Long categoryId;

    @NotNull(
            message = "La marca es obligatoria"
    )
    private Long brandId;

    private Long supplierId;
    private Integer discountPercent = 0;
    private Boolean freeShipping = false;
    private java.math.BigDecimal shippingCost = java.math.BigDecimal.ZERO;
    private Boolean requiresSerial = true;
    private List<String> initialSerialNumbers;

    public ProductCreateRequestDto() {
    }

    public String getName() {
        return name;
    }

    public void setName(
            String name
    ) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(
            String description
    ) {
        this.description = description;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(
            String sku
    ) {
        this.sku = sku;
    }

    public String getFactoryCode() {
        return factoryCode;
    }

    public void setFactoryCode(
            String factoryCode
    ) {
        this.factoryCode = factoryCode;
    }

    public BigDecimal getSalePrice() {
        return salePrice;
    }

    public void setSalePrice(
            BigDecimal salePrice
    ) {
        this.salePrice = salePrice;
    }

    public BigDecimal getCostPrice() {
        return costPrice;
    }

    public void setCostPrice(
            BigDecimal costPrice
    ) {
        this.costPrice = costPrice;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(
            Integer stock
    ) {
        this.stock = stock;
    }

    public Integer getMinimumStock() {
        return minimumStock;
    }

    public void setMinimumStock(
            Integer minimumStock
    ) {
        this.minimumStock = minimumStock;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(
            Long categoryId
    ) {
        this.categoryId = categoryId;
    }

    public Long getBrandId() {
        return brandId;
    }

    public void setBrandId(
            Long brandId
    ) {
        this.brandId = brandId;
    }

    public Long getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(
            Long supplierId
    ) {
        this.supplierId = supplierId;
    }

    public Integer getDiscountPercent() {
        return discountPercent;
    }

    public void setDiscountPercent(Integer discountPercent) {
        this.discountPercent = discountPercent;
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

    public List<String> getInitialSerialNumbers() {
        return initialSerialNumbers;
    }

    public void setInitialSerialNumbers(List<String> initialSerialNumbers) {
        this.initialSerialNumbers = initialSerialNumbers;
    }
}
