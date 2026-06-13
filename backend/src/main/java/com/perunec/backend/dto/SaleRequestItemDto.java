package com.perunec.backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class SaleRequestItemDto {

    @NotNull(
            message = "El producto es obligatorio"
    )
    private Long productId;

    @NotNull(
            message = "La cantidad es obligatoria"
    )
    @Min(
            value = 1,
            message = "La cantidad debe ser mayor a 0"
    )
    private Integer quantity;

    public SaleRequestItemDto() {
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }
}
