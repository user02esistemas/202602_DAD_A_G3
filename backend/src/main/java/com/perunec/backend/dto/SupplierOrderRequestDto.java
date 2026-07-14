package com.perunec.backend.dto;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public class SupplierOrderRequestDto {

    @NotNull(message = "El ID del proveedor es obligatorio")
    private Long supplierId;

    private String notes;

    @NotEmpty(message = "Debe solicitar al menos un producto")
    @Valid
    private List<SupplierOrderRequestItemDto> items;

    public SupplierOrderRequestDto() {
    }

    public Long getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(Long supplierId) {
        this.supplierId = supplierId;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public List<SupplierOrderRequestItemDto> getItems() {
        return items;
    }

    public void setItems(List<SupplierOrderRequestItemDto> items) {
        this.items = items;
    }
}
