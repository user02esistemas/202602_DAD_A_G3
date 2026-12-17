package com.perunec.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.perunec.backend.entity.ProductUnit;

public interface ProductUnitRepository extends JpaRepository<ProductUnit, Long> {

    Optional<ProductUnit> findBySerialNumberIgnoreCase(String serialNumber);

    boolean existsBySerialNumberIgnoreCase(String serialNumber);

    List<ProductUnit> findByProductIdOrderByCreatedAtDescIdDesc(Long productId);

    List<ProductUnit> findByProductIdAndStatusOrderByIdAsc(Long productId, String status);

    List<ProductUnit> findBySaleItemIdOrderByIdAsc(Long saleItemId);

    List<ProductUnit> findBySupplierOrderItemIdOrderByIdAsc(Long supplierOrderItemId);

    long countByProductIdAndStatus(Long productId, String status);
}
