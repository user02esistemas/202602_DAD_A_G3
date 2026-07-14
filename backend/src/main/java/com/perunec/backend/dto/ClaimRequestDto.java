package com.perunec.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class ClaimRequestDto {

    @NotNull(message = "El ID de la venta es obligatorio")
    private Long saleId;

    private String productSku;

    @NotBlank(message = "El motivo del reclamo es obligatorio")
    private String reason;

    public ClaimRequestDto() {
    }

    public Long getSaleId() {
        return saleId;
    }

    public void setSaleId(Long saleId) {
        this.saleId = saleId;
    }

    public String getProductSku() {
        return productSku;
    }

    public void setProductSku(String productSku) {
        this.productSku = productSku;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
