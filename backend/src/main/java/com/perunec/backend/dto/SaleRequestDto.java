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
    private String clientDocumentType;
    private String clientDocument;
    private String clientName;
    private String clientEmail;
    private String documentType;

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

    public String getClientDocumentType() {
        return clientDocumentType;
    }

    public void setClientDocumentType(String clientDocumentType) {
        this.clientDocumentType = clientDocumentType;
    }

    public String getClientDocument() {
        return clientDocument;
    }

    public void setClientDocument(String clientDocument) {
        this.clientDocument = clientDocument;
    }

    public String getClientName() {
        return clientName;
    }

    public void setClientName(String clientName) {
        this.clientName = clientName;
    }

    public String getClientEmail() {
        return clientEmail;
    }

    public void setClientEmail(String clientEmail) {
        this.clientEmail = clientEmail;
    }

    public String getDocumentType() {
        return documentType;
    }

    public void setDocumentType(String documentType) {
        this.documentType = documentType;
    }
}
