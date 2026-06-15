package com.perunec.backend.repository;

import com.perunec.backend.entity.ShipmentEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShipmentEventRepository extends JpaRepository<ShipmentEvent, Long> {

    List<ShipmentEvent> findBySaleIdOrderByCreatedAtAsc(Long saleId);
}
