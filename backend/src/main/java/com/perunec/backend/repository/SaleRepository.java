package com.perunec.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.perunec.backend.entity.Sale;

public interface SaleRepository
        extends JpaRepository<Sale, Long> {
}
