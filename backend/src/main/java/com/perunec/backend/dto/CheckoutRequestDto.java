package com.perunec.backend.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

public class CheckoutRequestDto {

    private List<CartItemRequestDto> items;

    @NotBlank
    private String paymentMethod;

    @NotBlank
    private String shippingCity;

    @NotBlank
    private String shippingAddress;

    public List<CartItemRequestDto> getItems() {
        return items;
    }

    public void setItems(List<CartItemRequestDto> items) {
        this.items = items;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getShippingCity() {
        return shippingCity;
    }

    public void setShippingCity(String shippingCity) {
        this.shippingCity = shippingCity;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }
}
