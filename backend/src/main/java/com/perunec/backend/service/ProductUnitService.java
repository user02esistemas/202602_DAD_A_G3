package com.perunec.backend.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.perunec.backend.dto.ProductUnitResponseDto;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.ProductUnit;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.SaleItem;
import com.perunec.backend.entity.SupplierOrder;
import com.perunec.backend.entity.SupplierOrderItem;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.ProductUnitRepository;

@Service
@Transactional
public class ProductUnitService {

    private static final Set<String> VALID_MANUAL_STATUSES = Set.of(
            "DISPONIBLE",
            "DEVUELTO",
            "EN_GARANTIA_PROVEEDOR",
            "DANADO"
    );

    private final ProductUnitRepository productUnitRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;

    public ProductUnitService(
            ProductUnitRepository productUnitRepository,
            ProductRepository productRepository,
            ProductService productService
    ) {
        this.productUnitRepository = productUnitRepository;
        this.productRepository = productRepository;
        this.productService = productService;
    }

    @Transactional(readOnly = true)
    public List<ProductUnitResponseDto> listByProduct(Long productId) {
        return productUnitRepository.findByProductIdOrderByCreatedAtDescIdDesc(productId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductUnitResponseDto> listAvailableByProduct(Long productId) {
        return productUnitRepository.findByProductIdAndStatusOrderByIdAsc(productId, "DISPONIBLE")
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductUnitResponseDto lookupBySerial(String serialNumber) {
        String clean = normalizeSerial(serialNumber);
        if (clean == null) {
            throw new IllegalArgumentException("Ingresa un número de serie válido.");
        }
        ProductUnit unit = productUnitRepository.findBySerialNumberIgnoreCase(clean)
                .orElseThrow(() -> new IllegalArgumentException("No existe ninguna unidad registrada con serie " + clean));
        return toResponse(unit);
    }

    public List<ProductUnitResponseDto> registerUnits(
            Long productId,
            List<String> serialNumbers,
            String notes,
            boolean increaseStock
    ) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

        List<String> cleaned = validateUniqueBatch(serialNumbers);
        List<ProductUnit> created = new ArrayList<>();
        String cleanNotes = notes != null && !notes.isBlank() ? notes.trim() : null;

        for (String serial : cleaned) {
            ensureNotRegistered(serial);
            ProductUnit unit = new ProductUnit();
            unit.setProduct(product);
            unit.setSerialNumber(serial);
            unit.setStatus("DISPONIBLE");
            unit.setNotes(cleanNotes);
            created.add(productUnitRepository.save(unit));
        }

        if (increaseStock && !created.isEmpty()) {
            product.setStock(product.getStock() + created.size());
            productRepository.save(product);
            productService.publishStock(product);
        }

        return created.stream().map(this::toResponse).toList();
    }

    public List<ProductUnit> createUnitsForReceipt(
            Product product,
            SupplierOrderItem orderItem,
            List<String> serialNumbers
    ) {
        List<String> cleaned = validateUniqueBatch(serialNumbers);
        List<ProductUnit> created = new ArrayList<>();
        for (String serial : cleaned) {
            ensureNotRegistered(serial);
            ProductUnit unit = new ProductUnit();
            unit.setProduct(product);
            unit.setSupplierOrderItem(orderItem);
            unit.setSerialNumber(serial);
            unit.setStatus("DISPONIBLE");
            unit.setNotes("Ingreso de orden ORD-" + String.format("%06d", orderItem.getSupplierOrder().getId()));
            created.add(productUnitRepository.save(unit));
        }
        return created;
    }

    public List<ProductUnit> assignUnitsToSaleItem(
            SaleItem saleItem,
            List<String> requestedSerials,
            boolean requireSerial
    ) {
        return assignUnitsToSaleItem(saleItem, requestedSerials, requireSerial, false);
    }

    public List<ProductUnit> assignUnitsToSaleItem(
            SaleItem saleItem,
            List<String> requestedSerials,
            boolean requireSerial,
            boolean allowCreateMissing
    ) {
        Product product = saleItem.getProduct();
        List<String> cleaned = requestedSerials == null
                ? List.of()
                : validateUniqueBatch(requestedSerials);

        if (cleaned.isEmpty()) {
            if (requireSerial && Boolean.TRUE.equals(product.getRequiresSerial())) {
                throw new IllegalArgumentException(
                        "Debes asignar " + saleItem.getQuantity() + " número(s) de serie (S/N) para \"" + product.getName() + "\"."
                );
            }
            return List.of();
        }

        if (cleaned.size() != saleItem.getQuantity()) {
            throw new IllegalArgumentException(
                    "La cantidad de números de serie (" + cleaned.size() + ") debe coincidir con la cantidad vendida (" + saleItem.getQuantity() + ") para " + product.getName()
            );
        }

        LocalDateTime now = LocalDateTime.now();
        List<ProductUnit> assigned = new ArrayList<>();
        for (String serial : cleaned) {
            ProductUnit unit = productUnitRepository.findBySerialNumberIgnoreCase(serial).orElse(null);
            if (unit == null) {
                if (!allowCreateMissing) {
                    throw new IllegalArgumentException("Número de serie no registrado: " + serial);
                }
                unit = new ProductUnit();
                unit.setProduct(product);
                unit.setSerialNumber(serial);
                unit.setNotes("Asignado en preparación de pedido #" + saleItem.getSale().getId());
            } else {
                if (!unit.getProduct().getId().equals(product.getId())) {
                    throw new IllegalArgumentException("La serie " + serial + " pertenece a otro producto (" + unit.getProduct().getName() + ").");
                }
                if (!"DISPONIBLE".equals(unit.getStatus())) {
                    throw new IllegalArgumentException("La serie " + serial + " no está disponible (estado actual: " + unit.getStatus() + ").");
                }
            }
            unit.setStatus("VENDIDO");
            unit.setSaleItem(saleItem);
            unit.setSoldAt(now);
            assigned.add(productUnitRepository.save(unit));
        }
        return assigned;
    }

    public ProductUnitResponseDto updateStatus(Long unitId, String status, String notes) {
        ProductUnit unit = productUnitRepository.findById(unitId)
                .orElseThrow(() -> new RuntimeException("Unidad no encontrada."));

        String targetStatus = status != null ? status.trim().toUpperCase(Locale.ROOT) : "";
        if (!VALID_MANUAL_STATUSES.contains(targetStatus)) {
            throw new IllegalArgumentException("Estado inválido. Usa DISPONIBLE, DEVUELTO, EN_GARANTIA_PROVEEDOR o DANADO.");
        }

        String previousStatus = unit.getStatus();
        if ("VENDIDO".equals(previousStatus) && "DISPONIBLE".equals(targetStatus)) {
            unit.setSaleItem(null);
            unit.setSoldAt(null);
        }

        unit.setStatus(targetStatus);
        if (notes != null) {
            unit.setNotes(notes.isBlank() ? null : notes.trim());
        }
        ProductUnit saved = productUnitRepository.save(unit);

        Product product = unit.getProduct();
        if (Boolean.TRUE.equals(product.getRequiresSerial())) {
            boolean wasAvailable = "DISPONIBLE".equals(previousStatus);
            boolean isAvailable = "DISPONIBLE".equals(targetStatus);
            if (!wasAvailable && isAvailable) {
                product.setStock(product.getStock() + 1);
                productRepository.save(product);
                productService.publishStock(product);
            } else if (wasAvailable && !isAvailable && product.getStock() > 0) {
                product.setStock(product.getStock() - 1);
                productRepository.save(product);
                productService.publishStock(product);
            }
        }

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<String> serialsForSaleItem(Long saleItemId) {
        if (saleItemId == null) return List.of();
        return productUnitRepository.findBySaleItemIdOrderByIdAsc(saleItemId)
                .stream()
                .map(ProductUnit::getSerialNumber)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> serialsForSupplierOrderItem(Long supplierOrderItemId) {
        if (supplierOrderItemId == null) return List.of();
        return productUnitRepository.findBySupplierOrderItemIdOrderByIdAsc(supplierOrderItemId)
                .stream()
                .map(ProductUnit::getSerialNumber)
                .toList();
    }

    public ProductUnitResponseDto toResponse(ProductUnit unit) {
        Product p = unit.getProduct();
        SupplierOrderItem soi = unit.getSupplierOrderItem();
        SupplierOrder so = soi != null ? soi.getSupplierOrder() : null;
        SaleItem si = unit.getSaleItem();
        Sale sale = si != null ? si.getSale() : null;

        String clientName = null;
        String clientDocument = null;
        if (sale != null) {
            if (sale.getUser() != null) {
                clientName = sale.getUser().getFirstName() + " " + sale.getUser().getLastName();
                clientDocument = sale.getUser().getDni();
            } else {
                clientName = sale.getClientName();
                clientDocument = sale.getClientDocument();
            }
        }

        return new ProductUnitResponseDto(
                unit.getId(),
                p.getId(),
                p.getName(),
                p.getSku(),
                unit.getSerialNumber(),
                unit.getStatus(),
                unit.getNotes(),
                unit.getCreatedAt(),
                unit.getSoldAt(),
                so != null ? so.getId() : null,
                so != null && so.getSupplier() != null ? so.getSupplier().getBusinessName() : null,
                so != null ? so.getOrderDate() : null,
                sale != null ? sale.getId() : null,
                sale != null ? sale.getReceiptCode() : null,
                clientName,
                clientDocument,
                sale != null ? sale.getSaleDate() : null
        );
    }

    public static String normalizeSerial(String serial) {
        if (serial == null) return null;
        String clean = serial.trim().toUpperCase(Locale.ROOT);
        return clean.isEmpty() ? null : clean;
    }

    public static List<String> validateUniqueBatch(List<String> serialNumbers) {
        if (serialNumbers == null || serialNumbers.isEmpty()) {
            return List.of();
        }
        Set<String> seen = new LinkedHashSet<>();
        for (String raw : serialNumbers) {
            String clean = normalizeSerial(raw);
            if (clean == null) {
                throw new IllegalArgumentException("No se permiten números de serie vacíos.");
            }
            if (clean.length() > 100) {
                throw new IllegalArgumentException("El número de serie " + clean + " supera los 100 caracteres.");
            }
            if (!seen.add(clean)) {
                throw new IllegalArgumentException("El número de serie " + clean + " está repetido en el envío.");
            }
        }
        return List.copyOf(seen);
    }

    private void ensureNotRegistered(String serial) {
        productUnitRepository.findBySerialNumberIgnoreCase(serial).ifPresent(existing -> {
            throw new IllegalArgumentException(
                    "El número de serie " + serial + " ya está registrado en el producto \"" + existing.getProduct().getName() + "\"."
            );
        });
    }
}
