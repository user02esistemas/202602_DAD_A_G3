package com.perunec.backend.dto;

import java.util.List;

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
    private Boolean requiresSerial;
    private List<String> serialNumbers;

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
        this(id, productId, productName, productSku, productFactoryCode, productImage,
                quantityRequested, quantityReceived, notes, false, List.of());
    }

    public SupplierOrderItemResponseDto(
            Long id,
            Long productId,
            String productName,
            String productSku,
            String productFactoryCode,
            String productImage,
            Integer quantityRequested,
            Integer quantityReceived,
            String notes,
            Boolean requiresSerial,
            List<String> serialNumbers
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
        this.requiresSerial = requiresSerial;
        this.serialNumbers = serialNumbers != null ? serialNumbers : List.of();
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

    public Boolean getRequiresSerial() {
        return requiresSerial;
    }

    public List<String> getSerialNumbers() {
        return serialNumbers;
    }
}
