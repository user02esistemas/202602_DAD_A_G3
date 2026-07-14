package com.perunec.backend.dto;

public class SupplierOrderItemResponseDto {

    private Long id;
    private Long productId;
    private String productName;
    private String productSku;
    private String productFactoryCode;
    private String productImage;
    private Integer quantityRequested;
    private Integer quantityReceived;
    private String notes;

    public SupplierOrderItemResponseDto(
            Long id,
            Long productId,
            String productName,
            String productSku,
            String productFactoryCode,
            String productImage,
            Integer quantityRequested,
            Integer quantityReceived,
            String notes
    ) {
        this.id = id;
        this.productId = productId;
        this.productName = productName;
        this.productSku = productSku;
        this.productFactoryCode = productFactoryCode;
        this.productImage = productImage;
        this.quantityRequested = quantityRequested;
        this.quantityReceived = quantityReceived;
        this.notes = notes;
    }

    public Long getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public String getProductSku() {
        return productSku;
    }

    public String getProductFactoryCode() {
        return productFactoryCode;
    }

    public String getProductImage() {
        return productImage;
    }

    public Integer getQuantityRequested() {
        return quantityRequested;
    }

    public Integer getQuantityReceived() {
        return quantityReceived;
    }

    public String getNotes() {
        return notes;
      }
}
