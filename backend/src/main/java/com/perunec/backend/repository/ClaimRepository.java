package com.perunec.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.perunec.backend.entity.Claim;

public interface ClaimRepository extends JpaRepository<Claim, Long> {
    List<Claim> findAllByOrderByCreatedAtDesc();
    List<Claim> findBySaleUserEmailOrderByCreatedAtDesc(String email);
}
