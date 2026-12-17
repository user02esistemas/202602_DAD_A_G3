package com.perunec.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.perunec.backend.dto.SaleItemResponseDto;
import com.perunec.backend.dto.SaleRequestDto;
import com.perunec.backend.dto.SaleRequestItemDto;
import com.perunec.backend.dto.SaleResponseDto;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.SaleItem;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.SaleRepository;

@Service
@Transactional
public class SaleService {

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final ProductUnitService productUnitService;

    public SaleService(
            SaleRepository saleRepository,
            ProductRepository productRepository,
            ProductUnitService productUnitService
    ) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.productUnitService = productUnitService;
    }

    public SaleResponseDto createSale(
            SaleRequestDto dto
    ) {
        if (dto.getItems() == null || dto.getItems().isEmpty()) {
            throw new RuntimeException(
                    "El carrito debe contener al menos un producto"
            );
        }

        Sale sale = new Sale();
        sale.setPaymentMethod(
                dto.getPaymentMethod() != null && !dto.getPaymentMethod().isBlank()
                        ? dto.getPaymentMethod().trim()
                        : "Efectivo"
        );
        sale.setSaleDate(LocalDateTime.now());

        List<SaleItem> items = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (SaleRequestItemDto itemDto : dto.getItems()) {
            Product product = findProductById(
                    itemDto.getProductId()
            );

            if (!product.getActive()) {
                throw new RuntimeException(
                        "El producto " + product.getName() + " no está disponible"
                );
            }

            if (itemDto.getQuantity() == null || itemDto.getQuantity() <= 0) {
                throw new RuntimeException(
                        "La cantidad debe ser mayor a 0"
                );
            }

            if (product.getStock() < itemDto.getQuantity()) {
                throw new RuntimeException(
                        "Stock insuficiente para el producto " + product.getName()
                );
            }

            BigDecimal unitPrice = product.getEffectiveSalePrice();
            BigDecimal amount = unitPrice.multiply(
                    BigDecimal.valueOf(itemDto.getQuantity())
            );

            SaleItem item = new SaleItem();
            item.setSale(sale);
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setQuantity(itemDto.getQuantity());
            item.setUnitPrice(unitPrice);
            item.setAmount(amount);

            items.add(item);
            totalAmount = totalAmount.add(amount);

            product.setStock(
                    product.getStock() - itemDto.getQuantity()
            );
            productRepository.save(product);
        }

        sale.setTotalAmount(totalAmount);
        sale.setItems(items);
        sale.setClientDocumentType(dto.getClientDocumentType());
        sale.setClientDocument(dto.getClientDocument());
        sale.setClientName(dto.getClientName());
        sale.setClientEmail(dto.getClientEmail());
        sale.setDocumentType(dto.getDocumentType() != null && !dto.getDocumentType().isBlank() ? dto.getDocumentType() : "BOLETA");

        Sale savedSale = saleRepository.save(sale);

        for (int i = 0; i < savedSale.getItems().size(); i++) {
            SaleItem savedItem = savedSale.getItems().get(i);
            List<String> serials = dto.getItems().get(i).getSerialNumbers();
            productUnitService.assignUnitsToSaleItem(savedItem, serials, true);
        }

        return toResponse(savedSale);
    }

    public List<SaleResponseDto> findAll() {
        return saleRepository
                .findAll()
                .stream()
                .filter(sale -> sale.getShippingAddress() == null)
                .map(this::toResponse)
                .toList();
    }

    public SaleResponseDto findById(
            Long id
    ) {
        Sale sale = saleRepository
                .findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Venta no encontrada"
                ));

        return toResponse(sale);
    }

    public SaleResponseDto findByReceiptCode(
            String receiptCode
    ) {
        String cleanCode = receiptCode != null ? receiptCode.trim().toUpperCase() : "";
        Sale sale = saleRepository
                .findByReceiptCode(cleanCode)
                .orElseThrow(() -> new RuntimeException(
                        "Comprobante no encontrado con el código especificado."
                ));

        return toResponse(sale);
    }

    private Product findProductById(
            Long id
    ) {
        return productRepository
                .findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Producto no encontrado"
                ));
    }

    private SaleResponseDto toResponse(
            Sale sale
    ) {
        List<SaleItemResponseDto> items = sale.getItems()
                .stream()
                .map(item -> new SaleItemResponseDto(
                        item.getProduct().getId(),
                        item.getProductName(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getAmount(),
                        item.getProduct().getSku(),
                        null,
                        null,
                        null,
                        Boolean.TRUE.equals(item.getProduct().getRequiresSerial()),
                        productUnitService.serialsForSaleItem(item.getId())
                ))
                .toList();

        String clientDocumentType = sale.getClientDocumentType();
        String clientDocument = sale.getClientDocument();
        String clientName = sale.getClientName();
        String clientEmail = sale.getClientEmail();
        if (sale.getUser() != null) {
            if (clientName == null || clientName.isBlank()) {
                clientName = (sale.getUser().getFirstName() + " " + sale.getUser().getLastName()).trim();
            }
            if (clientDocument == null || clientDocument.isBlank()) {
                clientDocument = sale.getUser().getDni();
                if (clientDocument != null && !clientDocument.isBlank() && clientDocumentType == null) {
                    clientDocumentType = "DNI";
                }
            }
            if (clientEmail == null || clientEmail.isBlank()) {
                clientEmail = sale.getUser().getEmail();
            }
        }

        SaleResponseDto dto = new SaleResponseDto(
                sale.getId(),
                sale.getTotalAmount(),
                sale.getPaymentMethod(),
                sale.getSaleDate(),
                items,
                clientDocumentType,
                clientDocument,
                clientName,
                clientEmail,
                sale.getDocumentType() != null ? sale.getDocumentType() : "BOLETA",
                sale.getReceiptCode()
        );
        dto.setShippingCost(sale.getShippingCost());
        return dto;
    }
}
