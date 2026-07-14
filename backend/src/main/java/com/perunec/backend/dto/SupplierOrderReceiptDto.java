package com.perunec.backend.dto;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

public class SupplierOrderReceiptDto {

    @NotBlank(message = "El estado de recepción es obligatorio")
    private String status;

    private String notes;

    @NotEmpty(message = "Debe enviar las cantidades recibidas de los productos")
    @Valid
    private List<SupplierOrderItemReceiptDto> items;

    public SupplierOrderReceiptDto() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public List<SupplierOrderItemReceiptDto> getItems() {
        return items;
    }

    public void setItems(List<SupplierOrderItemReceiptDto> items) {
        this.items = items;
    }
}
