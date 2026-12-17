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

    private Double shippingLatitude;
    private Double shippingLongitude;
    private String demoCardId;

    @jakarta.validation.constraints.Pattern(regexp = "[0-9]{4}")
    private String demoCardLastFour;

    public String getDemoCardLastFour() { return demoCardLastFour; }
    public void setDemoCardLastFour(String value) { demoCardLastFour = value; }

    private boolean useSavedCard;

    public Double getShippingLatitude() { return shippingLatitude; }
    public void setShippingLatitude(Double value) { shippingLatitude = value; }
    public Double getShippingLongitude() { return shippingLongitude; }
    public void setShippingLongitude(Double value) { shippingLongitude = value; }
    public String getDemoCardId() { return demoCardId; }
    public void setDemoCardId(String value) { demoCardId = value; }

    public boolean isUseSavedCard() { return useSavedCard; }
    public void setUseSavedCard(boolean value) { useSavedCard = value; }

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
