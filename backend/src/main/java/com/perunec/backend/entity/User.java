package com.perunec.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;

    @Column(
            name = "first_name",
            nullable = false
    )
    private String firstName;

    @Column(
            name = "last_name",
            nullable = false
    )
    private String lastName;

    @Column(
            nullable = false,
            unique = true
    )
    private String email;

    @Column(
            length = 20
    )
    private String phone;

    @Column(
            length = 8,
            unique = true
    )
    private String dni;

    @Column(name = "saved_shipping_city", length = 80)
    private String savedShippingCity;

    @Column(name = "saved_shipping_address", length = 250)
    private String savedShippingAddress;

    @Column(name = "saved_demo_card", length = 20)
    private String savedDemoCard;

    @Column(name = "demo_card_holder", length = 80)
    private String demoCardHolder;

    @Column(name = "demo_card_last_four", length = 4)
    private String demoCardLastFour;

    @Column(name = "demo_card_expiry_month")
    private Integer demoCardExpiryMonth;

    @Column(name = "demo_card_expiry_year")
    private Integer demoCardExpiryYear;

    public String getDemoCardHolder() { return demoCardHolder; }
    public void setDemoCardHolder(String value) { demoCardHolder = value; }
    public String getDemoCardLastFour() { return demoCardLastFour; }
    public void setDemoCardLastFour(String value) { demoCardLastFour = value; }
    public Integer getDemoCardExpiryMonth() { return demoCardExpiryMonth; }
    public void setDemoCardExpiryMonth(Integer value) { demoCardExpiryMonth = value; }
    public Integer getDemoCardExpiryYear() { return demoCardExpiryYear; }
    public void setDemoCardExpiryYear(Integer value) { demoCardExpiryYear = value; }


    @Column(name = "google_subject", length = 255, unique = true)
    private String googleSubject;

    public String getGoogleSubject() { return googleSubject; }
    public void setGoogleSubject(String value) { googleSubject = value; }

    public String getSavedDemoCard() { return savedDemoCard; }
    public void setSavedDemoCard(String value) { savedDemoCard = value; }

    public String getSavedShippingCity() { return savedShippingCity; }
    public void setSavedShippingCity(String value) { savedShippingCity = value; }
    public String getSavedShippingAddress() { return savedShippingAddress; }
    public void setSavedShippingAddress(String value) { savedShippingAddress = value; }

    @Column(
            name = "password_hash",
            nullable = false
    )
    private String passwordHash;

    @Column(
            nullable = false
    )
    private Boolean active;

    @ManyToOne
    @JoinColumn(
            name = "role_id",
            nullable = false
    )
    private Role role;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    public User() {
    }

    @PrePersist
    protected void onCreate() {

        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();

    }

    @PreUpdate
    protected void onUpdate() {

        this.updatedAt = LocalDateTime.now();

    }

    public Long getId() {
        return id;
    }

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

    public String getPhone() {
        return phone;
    }

    public void setPhone(
            String phone
    ) {
        this.phone = phone;
    }

    public String getDni() {
        return dni;
    }

    public void setDni(
            String dni
    ) {
        this.dni = dni;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(
            String passwordHash
    ) {
        this.passwordHash = passwordHash;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(
            Boolean active
    ) {
        this.active = active;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(
            Role role
    ) {
        this.role = role;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
