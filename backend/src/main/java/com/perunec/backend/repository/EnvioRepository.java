package com.perunec.backend.repository;

import com.perunec.backend.entity.Envio;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EnvioRepository extends JpaRepository<Envio, Long> {

    List<Envio> findByRepartidorId(Long repartidorId);

    List<Envio> findByRepartidorEmail(String email);

    Optional<Envio> findBySaleId(Long saleId);

    List<Envio> findAllByOrderByIdDesc();
}
