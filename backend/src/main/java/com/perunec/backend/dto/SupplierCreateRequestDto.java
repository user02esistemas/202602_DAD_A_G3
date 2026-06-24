package com.perunec.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class SupplierCreateRequestDto {

    @NotBlank(
            message = "La razon social es obligatoria"
    )
    @Size(
            max = 200,
            message = "La razon social no debe superar los 200 caracteres"
    )
    private String businessName;

    @Size(
            max = 20,
            message = "El documento no debe superar los 20 caracteres"
    )
    private String taxId;

    @Size(
            max = 150,
            message = "El nombre de contacto no debe superar los 150 caracteres"
    )
    private String contactName;

    @Size(
            max = 50,
            message = "El telefono no debe superar los 50 caracteres"
    )
    private String phone;

    @Email(
            message = "Correo invalido"
    )
    @Size(
            max = 150,
            message = "El correo no debe superar los 150 caracteres"
    )
    private String email;

    @Size(
            max = 1000,
            message = "La direccion no debe superar los 1000 caracteres"
    )
    private String address;

    public SupplierCreateRequestDto() {
    }

    public String getBusinessName() {
        return businessName;
    }

    public void setBusinessName(
            String businessName
    ) {
        this.businessName = businessName;
    }

    public String getTaxId() {
        return taxId;
    }

    public void setTaxId(
            String taxId
    ) {
        this.taxId = taxId;
    }

    public String getContactName() {
        return contactName;
    }

    public void setContactName(
            String contactName
    ) {
        this.contactName = contactName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(
            String phone
    ) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(
            String email
    ) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(
            String address
    ) {
        this.address = address;
    }

    private java.util.List<Long> categoryIds;

    public java.util.List<Long> getCategoryIds() {
        return categoryIds;
    }

    public void setCategoryIds(java.util.List<Long> categoryIds) {
        this.categoryIds = categoryIds;
    }
}
