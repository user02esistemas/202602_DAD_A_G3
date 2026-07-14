package com.perunec.backend.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.perunec.backend.dto.ClaimRequestDto;
import com.perunec.backend.dto.ClaimResponseDto;
import com.perunec.backend.entity.Claim;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.repository.ClaimRepository;
import com.perunec.backend.repository.SaleRepository;

@Service
@Transactional
public class ClaimService {

    private final ClaimRepository claimRepository;
    private final SaleRepository saleRepository;

    public ClaimService(ClaimRepository claimRepository, SaleRepository saleRepository) {
        this.claimRepository = claimRepository;
        this.saleRepository = saleRepository;
    }

    public ClaimResponseDto createClaim(ClaimRequestDto dto) {
        Sale sale = saleRepository.findById(dto.getSaleId())
                .orElseThrow(() -> new RuntimeException("Venta no encontrada"));

        boolean alreadyClaimed = claimRepository.findAllByOrderByCreatedAtDesc().stream()
                .anyMatch(c -> c.getSale().getId().equals(dto.getSaleId())
                        && ((dto.getProductSku() == null && c.getProductSku() == null)
                            || (dto.getProductSku() != null && dto.getProductSku().equals(c.getProductSku())))
                        && ("PENDIENTE".equals(c.getStatus()) || "APROBADO".equals(c.getStatus())));

        if (alreadyClaimed) {
            throw new RuntimeException("El cliente ya registró un reclamo para este producto/comprobante anteriormente.");
        }

        Claim claim = new Claim();
        claim.setSale(sale);
        claim.setProductSku(dto.getProductSku() != null ? dto.getProductSku().trim() : null);
        claim.setReason(dto.getReason().trim());
        claim.setStatus("PENDIENTE");
        claim.setCreatedAt(LocalDateTime.now());

        Claim saved = claimRepository.save(claim);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ClaimResponseDto> findAllClaims() {
        return claimRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ClaimResponseDto updateClaimStatus(Long id, String status, String resolution) {
        Claim claim = claimRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reclamo no encontrado"));

        if (!"APROBADO".equals(status) && !"RECHAZADO".equals(status) && !"PENDIENTE".equals(status)) {
            throw new IllegalArgumentException("Estado de reclamo no válido");
        }

        claim.setStatus(status);
        if ("APROBADO".equals(status)) {
            claim.setResolution(resolution != null ? resolution.trim() : "RESOLUCIÓN GENERAL");
        } else {
            claim.setResolution(null);
        }
        Claim saved = claimRepository.save(claim);
        return toResponse(saved);
    }

    private ClaimResponseDto toResponse(Claim claim) {
        Sale s = claim.getSale();
        return new ClaimResponseDto(
                claim.getId(),
                s.getId(),
                s.getReceiptCode(),
                s.getClientName(),
                s.getClientDocument(),
                claim.getProductSku(),
                claim.getReason(),
                claim.getStatus(),
                claim.getResolution(),
                claim.getCreatedAt()
        );
    }
}
