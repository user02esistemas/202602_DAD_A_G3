package com.perunec.backend.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;

    @Column(
            nullable = false,
            length = 150
    )
    private String name;

    @Column(
            columnDefinition = "TEXT"
    )
    private String description;

    @Column(
            nullable = false,
            unique = true,
            length = 50
    )
    private String sku;

    @Column(
            name = "factory_code",
            length = 100
    )
    private String factoryCode;

    @ManyToOne(
            optional = true,
            fetch = FetchType.LAZY
    )
    @JoinColumn(
            name = "supplier_id"
    )
    private Supplier supplier;

    @ManyToOne(
            optional = false,
            fetch = FetchType.LAZY
    )
    @JoinColumn(
            name = "category_id",
            nullable = false
    )
    private Category category;

    @ManyToOne(
            optional = false,
            fetch = FetchType.LAZY
    )
    @JoinColumn(
            name = "brand_id",
            nullable = false
    )
    private Brand brand;

    @Column(
            nullable = false,
            precision = 10,
            scale = 2,
            name = "cost_price"
    )
    private BigDecimal costPrice;

    @Column(
            nullable = false,
            precision = 10,
            scale = 2,
            name = "sale_price"
    )
    private BigDecimal salePrice;

    @Column(
            nullable = false,
            name = "minimum_stock"
    )
    private Integer minimumStock;

    @Column(
            nullable = false
    )
    private Integer stock;

    @Column(
            nullable = false
    )
    private Boolean active;

    @Column(
            name = "discount_percent",
            nullable = false
    )
    private Integer discountPercent = 0;

    @Column(
            name = "free_shipping",
            nullable = false
    )
    private Boolean freeShipping = false;

    @Column(
            name = "shipping_cost",
            nullable = false,
            precision = 10,
            scale = 2
    )
    private java.math.BigDecimal shippingCost = java.math.BigDecimal.ZERO;

    @Column(
            name = "requires_serial",
            nullable = false
    )
    private Boolean requiresSerial = true;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    public Product() {
    }

    @PrePersist
    protected void onCreate() {

        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();

    }

    @PreUpdate
    protected void onUpdate() {

        this.updatedAt = LocalDateTime.now();

    }

    public Long getId() {
        return id;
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

    public Supplier getSupplier() {
        return supplier;
    }

    public void setSupplier(
            Supplier supplier
    ) {
        this.supplier = supplier;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(
            Category category
    ) {
        this.category = category;
    }

    public Brand getBrand() {
        return brand;
    }

    public void setBrand(
            Brand brand
    ) {
        this.brand = brand;
    }

    public BigDecimal getCostPrice() {
        return costPrice;
    }

    public void setCostPrice(
            BigDecimal costPrice
    ) {
        this.costPrice = costPrice;
    }

    public BigDecimal getSalePrice() {
        return salePrice;
    }

    public void setSalePrice(
            BigDecimal salePrice
    ) {
        this.salePrice = salePrice;
    }

    public Integer getMinimumStock() {
        return minimumStock;
    }

    public void setMinimumStock(
            Integer minimumStock
    ) {
        this.minimumStock = minimumStock;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(
            Integer stock
    ) {
        this.stock = stock;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(
            Boolean active
    ) {
        this.active = active;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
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
        this.requiresSerial = requiresSerial != null ? requiresSerial : false;
    }

    @Transient
    public BigDecimal getEffectiveSalePrice() {
        BigDecimal base = salePrice != null ? salePrice : BigDecimal.ZERO;
        if (discountPercent != null && discountPercent > 0 && discountPercent < 100) {
            return base
                    .multiply(BigDecimal.valueOf(100 - discountPercent))
                    .divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
        }
        return base;
    }
}
