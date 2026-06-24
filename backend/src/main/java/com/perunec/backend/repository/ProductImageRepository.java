package com.perunec.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.perunec.backend.entity.ProductImage;

public interface ProductImageRepository
        extends JpaRepository<ProductImage, Long> {

    Optional<ProductImage> findByProductIdAndIsPrimaryTrue(
            Long productId
    );

    List<ProductImage> findByProductId(
            Long productId
    );
}

