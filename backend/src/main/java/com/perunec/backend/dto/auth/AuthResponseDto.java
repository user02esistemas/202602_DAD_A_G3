package com.perunec.backend.dto.auth;

public class AuthResponseDto {

    private String token;

    private String type;

    private Long id;

    private String firstName;

    private String lastName;

    private String email;

    private String role;

    private String phone;

    private String dni;

    public AuthResponseDto(
            String token,
            Long id,
            String firstName,
            String lastName,
            String email,
            String role,
            String phone,
            String dni
    ) {
        this.token = token;
        this.type = "Bearer";
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.role = role;
        this.phone = phone;
        this.dni = dni;
    }

    public String getToken() {
        return token;
    }

    public String getType() {
        return type;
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

    public String getRole() {
        return role;
    }

    public String getPhone() {
        return phone;
    }

    public String getDni() {
        return dni;
    }
}