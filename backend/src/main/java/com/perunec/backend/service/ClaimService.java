package com.perunec.backend.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.perunec.backend.dto.ClaimRequestDto;
import com.perunec.backend.dto.ClaimResponseDto;
import com.perunec.backend.entity.Claim;
import com.perunec.backend.entity.ProductUnit;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.SupplierOrder;
import com.perunec.backend.entity.SupplierOrderItem;
import com.perunec.backend.repository.ClaimRepository;
import com.perunec.backend.repository.ProductUnitRepository;
import com.perunec.backend.repository.SaleRepository;

@Service
@Transactional
public class ClaimService {

    private final ClaimRepository claimRepository;
    private final SaleRepository saleRepository;
    private final ProductUnitRepository productUnitRepository;
    private final ProductUnitService productUnitService;

    public ClaimService(
            ClaimRepository claimRepository,
            SaleRepository saleRepository,
            ProductUnitRepository productUnitRepository,
            ProductUnitService productUnitService
    ) {
        this.claimRepository = claimRepository;
        this.saleRepository = saleRepository;
        this.productUnitRepository = productUnitRepository;
        this.productUnitService = productUnitService;
    }

    public ClaimResponseDto createClaim(ClaimRequestDto dto) {
        Sale sale = saleRepository.findById(dto.getSaleId())
                .orElseThrow(() -> new RuntimeException("Venta no encontrada"));

        String serial = ProductUnitService.normalizeSerial(dto.getSerialNumber());
        ProductUnit unit = null;
        String resolvedSku = dto.getProductSku() != null ? dto.getProductSku().trim() : null;

        if (serial != null) {
            unit = productUnitRepository.findBySerialNumberIgnoreCase(serial)
                    .orElseThrow(() -> new IllegalArgumentException("Número de serie no registrado: " + serial));
            if (unit.getSaleItem() == null || !unit.getSaleItem().getSale().getId().equals(sale.getId())) {
                throw new IllegalArgumentException("La serie " + serial + " no corresponde a esta venta/comprobante.");
            }
            Long unitId = unit.getId();
            boolean unitAlreadyClaimed = claimRepository.findAllByOrderByCreatedAtDesc().stream()
                    .anyMatch(c -> c.getProductUnit() != null
                            && c.getProductUnit().getId().equals(unitId)
                            && ("PENDIENTE".equals(c.getStatus()) || "APROBADO".equals(c.getStatus())));
            if (unitAlreadyClaimed) {
                throw new IllegalStateException("Ya existe un reclamo registrado para la unidad " + serial + ".");
            }
            resolvedSku = unit.getProduct().getSku();
        } else {
            final String skuFilter = resolvedSku;
            boolean alreadyClaimed = claimRepository.findAllByOrderByCreatedAtDesc().stream()
                    .anyMatch(c -> c.getSale().getId().equals(dto.getSaleId())
                            && c.getProductUnit() == null
                            && ((skuFilter == null && c.getProductSku() == null)
                                || (skuFilter != null && skuFilter.equals(c.getProductSku())))
                            && ("PENDIENTE".equals(c.getStatus()) || "APROBADO".equals(c.getStatus())));

            if (alreadyClaimed) {
                throw new IllegalStateException("El cliente ya registró un reclamo para este producto/comprobante anteriormente.");
            }
        }

        Claim claim = new Claim();
        claim.setSale(sale);
        claim.setProductSku(resolvedSku);
        claim.setProductUnit(unit);
        claim.setSerialNumber(unit != null ? unit.getSerialNumber() : null);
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

    @Transactional(readOnly = true)
    public List<ClaimResponseDto> findCustomerClaims(String email) {
        return claimRepository.findBySaleUserEmailOrderByCreatedAtDesc(email).stream()
                .map(this::toResponse).toList();
    }

    public ClaimResponseDto updateClaimStatus(Long id, String status, String resolution) {
        return updateClaimStatus(id, status, resolution, null);
    }

    public ClaimResponseDto updateClaimStatus(Long id, String status, String resolution, String unitAction) {
        Claim claim = claimRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reclamo no encontrado"));

        if (!"APROBADO".equals(status) && !"RECHAZADO".equals(status) && !"PENDIENTE".equals(status)) {
            throw new IllegalArgumentException("Estado de reclamo no válido");
        }

        claim.setStatus(status);
        if ("APROBADO".equals(status)) {
            claim.setResolution(resolution != null ? resolution.trim() : "RESOLUCIÓN GENERAL");
            if (claim.getProductUnit() != null) {
                String action = unitAction != null ? unitAction.trim().toUpperCase() : "";
                String targetUnitStatus = switch (action) {
                    case "RESTOCK" -> "DISPONIBLE";
                    case "SUPPLIER_RMA" -> "EN_GARANTIA_PROVEEDOR";
                    case "DAMAGED" -> "DANADO";
                    default -> "DEVUELTO";
                };
                productUnitService.updateStatus(
                        claim.getProductUnit().getId(),
                        targetUnitStatus,
                        "Reclamo #" + claim.getId() + " (" + claim.getResolution() + ")"
                );
            }
        } else {
            claim.setResolution(null);
        }
        Claim saved = claimRepository.save(claim);
        return toResponse(saved);
    }

    private ClaimResponseDto toResponse(Claim claim) {
        Sale s = claim.getSale();
        ProductUnit unit = claim.getProductUnit();
        SupplierOrderItem soi = unit != null ? unit.getSupplierOrderItem() : null;
        SupplierOrder so = soi != null ? soi.getSupplierOrder() : null;

        String clientName = s.getClientName();
        String clientDocument = s.getClientDocument();
        if (s.getUser() != null) {
            if (clientName == null || clientName.isBlank()) {
                clientName = (s.getUser().getFirstName() + " " + s.getUser().getLastName()).trim();
            }
            if (clientDocument == null || clientDocument.isBlank()) {
                clientDocument = s.getUser().getDni();
            }
        }

        return new ClaimResponseDto(
                claim.getId(),
                s.getId(),
                s.getReceiptCode(),
                clientName,
                clientDocument,
                claim.getProductSku(),
                claim.getReason(),
                claim.getStatus(),
                claim.getResolution(),
                claim.getCreatedAt(),
                unit != null ? unit.getId() : null,
                claim.getSerialNumber() != null ? claim.getSerialNumber() : (unit != null ? unit.getSerialNumber() : null),
                unit != null ? unit.getStatus() : null,
                so != null ? so.getId() : null,
                so != null && so.getSupplier() != null ? so.getSupplier().getBusinessName() : null,
                so != null ? so.getOrderDate() : null
        );
    }
}
