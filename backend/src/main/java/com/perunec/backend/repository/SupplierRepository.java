package com.perunec.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.perunec.backend.entity.Supplier;

public interface SupplierRepository
        extends JpaRepository<Supplier, Long> {
}
