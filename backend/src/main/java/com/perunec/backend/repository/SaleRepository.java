package com.perunec.backend.repository;

import java.time.LocalDateTime;
import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;
import com.perunec.backend.entity.Sale;

public interface SaleRepository
        extends JpaRepository<Sale, Long> {

    List<Sale> findBySaleDateAfter(LocalDateTime date);

    List<Sale> findByUserEmailOrderBySaleDateDesc(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Sale> findByIdAndUserId(Long id, Long userId);

    Optional<Sale> findByReceiptCode(String receiptCode);

    List<Sale> findAllByOrderBySaleDateDesc();
}
