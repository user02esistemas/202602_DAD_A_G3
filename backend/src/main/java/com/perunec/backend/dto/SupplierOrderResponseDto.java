package com.perunec.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class SupplierOrderResponseDto {

    private Long id;
    private Long supplierId;
    private String supplierBusinessName;
    private String supplierContactName;
    private String supplierPhone;
    private String supplierEmail;
    private String status;
    private LocalDateTime orderDate;
    private String notes;
    private List<SupplierOrderItemResponseDto> items;

    public SupplierOrderResponseDto(
            Long id,
            Long supplierId,
            String supplierBusinessName,
            String supplierContactName,
            String supplierPhone,
            String supplierEmail,
            String status,
            LocalDateTime orderDate,
            String notes,
            List<SupplierOrderItemResponseDto> items
    ) {
        this.id = id;
        this.supplierId = supplierId;
        this.supplierBusinessName = supplierBusinessName;
        this.supplierContactName = supplierContactName;
        this.supplierPhone = supplierPhone;
        this.supplierEmail = supplierEmail;
        this.status = status;
        this.orderDate = orderDate;
        this.notes = notes;
        this.items = items;
    }

    public Long getId() {
        return id;
    }

    public Long getSupplierId() {
        return supplierId;
    }

    public String getSupplierBusinessName() {
        return supplierBusinessName;
    }

    public String getSupplierContactName() {
        return supplierContactName;
    }

    public String getSupplierPhone() {
        return supplierPhone;
    }

    public String getSupplierEmail() {
        return supplierEmail;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getOrderDate() {
        return orderDate;
    }

    public String getNotes() {
        return notes;
    }

    public List<SupplierOrderItemResponseDto> getItems() {
        return items;
    }
}
