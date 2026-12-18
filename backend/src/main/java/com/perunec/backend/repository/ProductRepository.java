package com.perunec.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.perunec.backend.entity.Product;

public interface ProductRepository
        extends JpaRepository<Product, Long> {

    Optional<Product> findBySku(
            String sku
    );

    boolean existsBySku(
            String sku
    );

    @Query("SELECT p FROM Product p WHERE p.active = true AND p.stock <= p.minimumStock ORDER BY p.stock ASC")
    List<Product> findCriticalStock();

    List<Product> findByActiveTrueOrderByIdAsc();

    Optional<Product> findByIdAndActiveTrue(Long id);

    @Query("""
            SELECT p FROM Product p
            WHERE p.active = true
            AND (
                LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(p.brand.name) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(p.category.name) LIKE LOWER(CONCAT('%', :query, '%'))
            )
            ORDER BY p.id ASC
            """)
    List<Product> searchPublic(@Param("query") String query);
}
