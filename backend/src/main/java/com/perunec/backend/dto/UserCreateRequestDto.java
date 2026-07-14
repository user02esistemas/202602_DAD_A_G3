package com.perunec.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class UserCreateRequestDto {

    @NotBlank(
            message = "El nombre es obligatorio"
    )
    private String firstName;

    @NotBlank(
            message = "El apellido es obligatorio"
    )
    private String lastName;

    @NotBlank(
            message = "El correo es obligatorio"
    )
    @Email(
            message = "Correo inválido"
    )
    private String email;

    @NotBlank(
            message = "La contraseña es obligatoria"
    )
    @Size(
            min = 6,
            message = "La contraseña debe tener mínimo 6 caracteres"
    )
    private String password;

    @NotNull(
            message = "El rol es obligatorio"
    )
    private Long roleId;

    private String phone;

    public UserCreateRequestDto() {}

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(
            String firstName
    ) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(
            String lastName
    ) {
        this.lastName = lastName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(
            String email
    ) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(
            String password
    ) {
        this.password = password;
    }

    public Long getRoleId() {
        return roleId;
    }

    public void setRoleId(
            Long roleId
    ) {
        this.roleId = roleId;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }
}