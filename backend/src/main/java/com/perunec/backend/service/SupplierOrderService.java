package com.perunec.backend.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.perunec.backend.dto.*;
import com.perunec.backend.entity.*;
import com.perunec.backend.repository.*;

@Service
@Transactional
public class SupplierOrderService {

    private final SupplierOrderRepository supplierOrderRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final ProductUnitService productUnitService;

    public SupplierOrderService(
            SupplierOrderRepository supplierOrderRepository,
            SupplierRepository supplierRepository,
            ProductRepository productRepository,
            ProductImageRepository productImageRepository,
            ProductUnitService productUnitService
    ) {
        this.supplierOrderRepository = supplierOrderRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.productImageRepository = productImageRepository;
        this.productUnitService = productUnitService;
    }

    public SupplierOrderResponseDto createSupplierOrder(SupplierOrderRequestDto dto) {
        Supplier supplier = supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new RuntimeException("Proveedor no encontrado."));

        SupplierOrder order = new SupplierOrder();
        order.setSupplier(supplier);
        order.setStatus("SOLICITADO");
        order.setNotes(dto.getNotes() != null ? dto.getNotes().trim() : null);
        order.setOrderDate(LocalDateTime.now());

        List<SupplierOrderItem> items = new ArrayList<>();
        for (SupplierOrderRequestItemDto itemDto : dto.getItems()) {
            Product product = productRepository.findById(itemDto.getProductId())
                    .orElseThrow(() -> new RuntimeException("Producto con ID " + itemDto.getProductId() + " no encontrado."));

            SupplierOrderItem item = new SupplierOrderItem();
            item.setSupplierOrder(order);
            item.setProduct(product);
            item.setQuantityRequested(itemDto.getQuantityRequested());
            item.setQuantityReceived(0);
            item.setNotes(itemDto.getNotes() != null ? itemDto.getNotes().trim() : null);
            items.add(item);
        }

        order.setItems(items);
        SupplierOrder saved = supplierOrderRepository.save(order);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<SupplierOrderResponseDto> findAllSupplierOrders() {
        return supplierOrderRepository.findAllByOrderByOrderDateDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public SupplierOrderResponseDto receiveSupplierOrder(Long id, SupplierOrderReceiptDto dto) {
        SupplierOrder order = supplierOrderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pedido al proveedor no encontrado."));

        if (!"SOLICITADO".equals(order.getStatus())) {
            throw new RuntimeException("Este pedido ya fue verificado, recibido o cerrado.");
        }

        String targetStatus = dto.getStatus().trim().toUpperCase();
        if (!"RECIBIDO_CONFORME".equals(targetStatus) && 
            !"RECIBIDO_CON_OBSERVACIONES".equals(targetStatus) && 
            !"RECHAZADO".equals(targetStatus) &&
            !"CON_INCIDENCIA".equals(targetStatus)) {
            throw new IllegalArgumentException("Estado de recepción no válido.");
        }

        order.setStatus(targetStatus);
        order.setNotes(dto.getNotes() != null ? dto.getNotes().trim() : null);

        // Map updates
        for (SupplierOrderItemReceiptDto update : dto.getItems()) {
            SupplierOrderItem match = order.getItems().stream()
                    .filter(item -> item.getId().equals(update.getItemId()))
                    .findFirst()
                    .orElseThrow(() -> new RuntimeException("Ítem de pedido " + update.getItemId() + " no pertenece a esta orden."));

            match.setQuantityReceived(update.getQuantityReceived());

            // If received (even with observations), ingest product stock and serial numbers
            if ("RECIBIDO_CONFORME".equals(targetStatus) || "RECIBIDO_CON_OBSERVACIONES".equals(targetStatus)) {
                Product product = match.getProduct();
                int receivedQty = update.getQuantityReceived() != null ? update.getQuantityReceived() : 0;
                if (receivedQty > 0) {
                    List<String> serials = update.getSerialNumbers();
                    boolean hasSerials = serials != null && !serials.isEmpty();
                    if (Boolean.TRUE.equals(product.getRequiresSerial())) {
                        if (!hasSerials || serials.size() != receivedQty) {
                            throw new IllegalArgumentException(
                                    "Debes ingresar los " + receivedQty + " números de serie recibidos para \"" + product.getName() + "\"."
                            );
                        }
                    } else if (hasSerials && serials.size() != receivedQty) {
                        throw new IllegalArgumentException(
                                "La cantidad de números de serie (" + serials.size() + ") debe coincidir con la cantidad recibida (" + receivedQty + ") para \"" + product.getName() + "\"."
                        );
                    }
                    if (hasSerials) {
                        productUnitService.createUnitsForReceipt(product, match, serials);
                    }
                }
                product.setStock(product.getStock() + receivedQty);
                productRepository.save(product);
            }
        }

        SupplierOrder saved = supplierOrderRepository.save(order);
        return toResponse(saved);
    }

    private SupplierOrderResponseDto toResponse(SupplierOrder order) {
        Supplier s = order.getSupplier();
        List<SupplierOrderItemResponseDto> items = order.getItems().stream()
                .map(item -> {
                    Product p = item.getProduct();
                    List<ProductImage> allImages = productImageRepository.findByProductId(p.getId());
                    String imageUrl = allImages.stream()
                            .filter(ProductImage::getIsPrimary)
                            .map(ProductImage::getImageUrl)
                            .findFirst()
                            .orElse(null);
                    if (imageUrl == null && !allImages.isEmpty()) {
                        imageUrl = allImages.get(0).getImageUrl();
                    }
                    return new SupplierOrderItemResponseDto(
                            item.getId(),
                            p.getId(),
                            p.getName(),
                            p.getSku(),
                            p.getFactoryCode(),
                            imageUrl,
                            item.getQuantityRequested(),
                            item.getQuantityReceived(),
                            item.getNotes(),
                            Boolean.TRUE.equals(p.getRequiresSerial()),
                            productUnitService.serialsForSupplierOrderItem(item.getId())
                    );
                })
                .toList();

        return new SupplierOrderResponseDto(
                order.getId(),
                s.getId(),
                s.getBusinessName(),
                s.getContactName(),
                s.getPhone(),
                s.getEmail(),
                order.getStatus(),
                order.getOrderDate(),
                order.getNotes(),
                items
        );
    }

    @Transactional
    public void deleteSupplierOrder(Long id) {
        SupplierOrder order = supplierOrderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado."));
                
        if (!"SOLICITADO".equals(order.getStatus())) {
            throw new RuntimeException("Solo se pueden eliminar pedidos en estado SOLICITADO.");
        }
        
        supplierOrderRepository.delete(order);
    }

    @Transactional
    public SupplierOrderResponseDto updateSupplierOrder(Long id, SupplierOrderRequestDto dto) {
        SupplierOrder order = supplierOrderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado."));
                
        if (!"SOLICITADO".equals(order.getStatus())) {
            throw new RuntimeException("Solo se pueden editar pedidos en estado SOLICITADO.");
        }
        
        Supplier supplier = supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new RuntimeException("Proveedor no encontrado."));
                
        order.setSupplier(supplier);
        order.setNotes(dto.getNotes() != null ? dto.getNotes().trim() : null);
        
        // Clear items and re-add
        order.getItems().clear();
        
        for (SupplierOrderRequestItemDto itemDto : dto.getItems()) {
            Product product = productRepository.findById(itemDto.getProductId())
                    .orElseThrow(() -> new RuntimeException("Producto con ID " + itemDto.getProductId() + " no encontrado."));
            
            SupplierOrderItem item = new SupplierOrderItem();
            item.setSupplierOrder(order);
            item.setProduct(product);
            item.setQuantityRequested(itemDto.getQuantityRequested());
            item.setQuantityReceived(0);
            item.setNotes(itemDto.getNotes() != null ? itemDto.getNotes().trim() : null);
            order.getItems().add(item);
        }
        
        SupplierOrder saved = supplierOrderRepository.save(order);
        return toResponse(saved);
    }
}
