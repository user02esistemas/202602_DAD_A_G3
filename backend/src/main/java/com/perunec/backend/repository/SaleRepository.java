package com.perunec.backend.repository;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import com.perunec.backend.entity.Sale;

public interface SaleRepository
        extends JpaRepository<Sale, Long> {

    List<Sale> findBySaleDateAfter(LocalDateTime date);

    List<Sale> findByUserEmailOrderBySaleDateDesc(String email);

    Optional<Sale> findByReceiptCode(String receiptCode);

    List<Sale> findAllByOrderBySaleDateDesc();
}
