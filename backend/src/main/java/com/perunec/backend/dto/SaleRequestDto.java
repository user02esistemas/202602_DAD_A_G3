package com.perunec.backend.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

public class SaleRequestDto {

    @Valid
    @NotEmpty(
            message = "El carrito debe contener al menos un producto"
    )
    private List<SaleRequestItemDto> items;

    private String paymentMethod;

    public SaleRequestDto() {
    }

    public List<SaleRequestItemDto> getItems() {
        return items;
    }

    public void setItems(List<SaleRequestItemDto> items) {
        this.items = items;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }
}
