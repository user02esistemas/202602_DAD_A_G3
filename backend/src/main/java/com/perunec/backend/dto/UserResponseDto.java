package com.perunec.backend.dto;

public class UserResponseDto {

    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private Long roleId;
    private String role;
    private Boolean active;
    private String phone;
    private String dni;

    public UserResponseDto(
            Long id,
            String firstName,
            String lastName,
            String email,
            Long roleId,
            String role,
            Boolean active,
            String phone,
            String dni
    ) {
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.roleId = roleId;
        this.role = role;
        this.active = active;
        this.phone = phone;
        this.dni = dni;
    }

    public Long getId() {
        return id;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public String getEmail() {
        return email;
    }

    public Long getRoleId() {
        return roleId;
    }

    public String getRole() {
        return role;
    }

    public Boolean getActive() {
        return active;
    }

    public String getPhone() {
        return phone;
    }

    public String getDni() {
        return dni;
    }
}