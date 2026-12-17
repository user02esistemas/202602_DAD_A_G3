package com.perunec.backend.service;

import com.perunec.backend.dto.CartItemRequestDto;
import com.perunec.backend.dto.CheckoutRequestDto;
import com.perunec.backend.dto.OrderResponseDto;
import com.perunec.backend.dto.SaleItemResponseDto;
import com.perunec.backend.dto.ShipmentEventResponseDto;
import com.perunec.backend.entity.Cart;
import com.perunec.backend.entity.CartItem;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.SaleItem;
import com.perunec.backend.entity.ShipmentEvent;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.CartRepository;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.SaleRepository;
import com.perunec.backend.repository.ShipmentEventRepository;
import com.perunec.backend.repository.UserRepository;
import com.perunec.backend.repository.ProductImageRepository;
import com.perunec.backend.entity.ProductImage;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class OrderService {

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final ShipmentEventRepository eventRepository;
    private final ProductService productService;
    private final NotificationService notificationService;
    private final ProductImageRepository productImageRepository;
    private final ProductUnitService productUnitService;

    public OrderService(
            SaleRepository saleRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            CartRepository cartRepository,
            ShipmentEventRepository eventRepository,
            ProductService productService,
            NotificationService notificationService,
            ProductImageRepository productImageRepository,
            ProductUnitService productUnitService
    ) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.cartRepository = cartRepository;
        this.eventRepository = eventRepository;
        this.productService = productService;
        this.notificationService = notificationService;
        this.productImageRepository = productImageRepository;
        this.productUnitService = productUnitService;
    }

    public OrderResponseDto checkout(String email, CheckoutRequestDto dto) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

        List<CartItemRequestDto> requestItems = dto.getItems();
        if (requestItems == null || requestItems.isEmpty()) {
            requestItems = cartRepository.findByUserEmail(email)
                    .map(cart -> cart.getItems().stream().map(this::toRequest).toList())
                    .orElse(List.of());
        }
        if (requestItems.isEmpty()) {
            throw new RuntimeException("El carrito debe contener al menos un producto");
        }

        Sale sale = new Sale();
        sale.setUser(user);
        sale.setPaymentMethod(dto.getPaymentMethod());
        sale.setStatus("RECIBIDO");
        sale.setShippingCity(dto.getShippingCity());
        sale.setShippingAddress(dto.getShippingAddress());
        applyShippingPoint(sale, dto.getShippingLatitude(), dto.getShippingLongitude());
        if ("tarjeta".equalsIgnoreCase(dto.getPaymentMethod())) {
            if (dto.isUseSavedCard()) {
                if (user.getDemoCardLastFour() == null
                        || user.getDemoCardExpiryYear() == null
                        || user.getDemoCardExpiryMonth() == null
                        || java.time.YearMonth.of(user.getDemoCardExpiryYear(),
                        user.getDemoCardExpiryMonth()).isBefore(java.time.YearMonth.now())) {
                    throw new IllegalArgumentException("Guarda una tarjeta de prueba vigente antes de usarla.");
                }
                sale.setDemoCardId("manual-demo");
                sale.setDemoCardLastFour(user.getDemoCardLastFour());
            } else if (dto.getDemoCardLastFour() != null) {
                sale.setDemoCardId("manual-demo");
                sale.setDemoCardLastFour(dto.getDemoCardLastFour());
            } else if (dto.getDemoCardId() != null) {
                sale.setDemoCardId(DemoCard.validate(dto.getDemoCardId()));
            }
        }
        sale.setEstimatedDelivery(LocalDateTime.now().plusDays(4));
        sale.setSaleDate(LocalDateTime.now());

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal shippingTotal = BigDecimal.ZERO;
        List<SaleItem> saleItems = new ArrayList<>();

        for (CartItemRequestDto itemDto : requestItems) {
            Product product = productRepository.findById(itemDto.getProductId())
                    .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new RuntimeException("El producto " + product.getName() + " no esta disponible");
            }
            if (product.getStock() < itemDto.getQuantity()) {
                throw new RuntimeException("Stock insuficiente para " + product.getName());
            }

            BigDecimal unitPrice = product.getEffectiveSalePrice();
            BigDecimal amount = unitPrice.multiply(BigDecimal.valueOf(itemDto.getQuantity()));
            subtotal = subtotal.add(amount);
            if (!Boolean.TRUE.equals(product.getFreeShipping()) && product.getShippingCost() != null) {
                shippingTotal = shippingTotal.add(product.getShippingCost());
            }

            SaleItem item = new SaleItem();
            item.setSale(sale);
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setQuantity(itemDto.getQuantity());
            item.setUnitPrice(unitPrice);
            item.setAmount(amount);
            saleItems.add(item);

            product.setStock(product.getStock() - itemDto.getQuantity());
            productRepository.save(product);
            productService.publishStock(product);
        }

        sale.setItems(saleItems);
        sale.setShippingCost(shippingTotal);
        sale.setTotalAmount(subtotal.add(shippingTotal));
        Sale savedSale = saleRepository.save(sale);
        addEvent(savedSale, "RECIBIDO", "Pedido registrado.");

        cartRepository.findByUserEmail(email).ifPresent(this::clearCart);

        notificationService.sendOrderEvent(
                user.getEmail(),
                "Tu pedido PeruNec #" + savedSale.getId() + " fue recibido",
                "Hemos recibido tu pedido. Estado actual: RECIBIDO."
        );

        return toResponse(savedSale);
    }

    public List<OrderResponseDto> myOrders(String email) {
        return saleRepository.findByUserEmailOrderBySaleDateDesc(email)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<OrderResponseDto> getAllOrders() {
        return saleRepository.findAllByOrderBySaleDateDesc()
                .stream()
                .filter(sale -> sale.getShippingAddress() != null)
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponseDto findOwnedOrder(Long saleId, String email) {
        Sale sale = saleRepository.findById(saleId)
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado"));
        if (sale.getUser() == null || email == null || !sale.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new AccessDeniedException("No tienes permiso para acceder a esta boleta.");
        }
        return toResponse(sale);
    }

    public OrderResponseDto updateStatus(Long saleId, String status) {
        return updateStatus(saleId, status, null);
    }

    public OrderResponseDto updateStatus(
            Long saleId,
            String status,
            Map<Long, List<String>> serialAssignments
    ) {
        Sale sale = saleRepository.findById(saleId)
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado"));
        if ("PREPARADO".equalsIgnoreCase(status)) {
            for (SaleItem item : sale.getItems()) {
                List<String> alreadyAssigned = productUnitService.serialsForSaleItem(item.getId());
                if (!alreadyAssigned.isEmpty()) {
                    continue;
                }
                List<String> requested = serialAssignments != null
                        ? serialAssignments.get(item.getProduct().getId())
                        : null;
                productUnitService.assignUnitsToSaleItem(item, requested, true, true);
            }
        }
        sale.setStatus(status);
        Sale savedSale = saleRepository.save(sale);
        addEvent(savedSale, status, "Tu pedido cambio a estado: " + status);
        if (savedSale.getUser() != null) {
            notificationService.sendOrderEvent(
                    savedSale.getUser().getEmail(),
                    "Actualizacion de pedido #" + savedSale.getId(),
                    "Tu pedido cambio a estado: " + status
            );
        }
        return toResponse(savedSale);
    }

    private CartItemRequestDto toRequest(CartItem item) {
        CartItemRequestDto dto = new CartItemRequestDto();
        dto.setProductId(item.getProduct().getId());
        dto.setQuantity(item.getQuantity());
        return dto;
    }

    private void clearCart(Cart cart) {
        cart.getItems().clear();
        cartRepository.save(cart);
    }

    private void addEvent(Sale sale, String status, String message) {
        ShipmentEvent event = new ShipmentEvent();
        event.setSale(sale);
        event.setStatus(status);
        event.setMessage(message);
        eventRepository.save(event);
    }

    private static void applyShippingPoint(Sale sale, Double latitude, Double longitude) {
        if (latitude == null && longitude == null) return;
        if (latitude == null || longitude == null || !Double.isFinite(latitude) || !Double.isFinite(longitude)
                || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            throw new IllegalArgumentException("Las coordenadas de entrega no son válidas.");
        }
        sale.setShippingLatitude(latitude);
        sale.setShippingLongitude(longitude);
    }

    private OrderResponseDto toResponse(Sale sale) {
        List<SaleItemResponseDto> items = sale.getItems().stream()
                .map(item -> {
                    Product prod = item.getProduct();
                    String imgUrl = productImageRepository.findByProductIdAndIsPrimaryTrue(prod.getId())
                            .map(ProductImage::getImageUrl)
                            .orElse(null);
                    return new SaleItemResponseDto(
                            prod.getId(),
                            item.getProductName(),
                            item.getQuantity(),
                            item.getUnitPrice(),
                            item.getAmount(),
                            prod.getSku(),
                            prod.getBrand() != null ? prod.getBrand().getName() : "Sin marca",
                            imgUrl,
                            prod.getDescription(),
                            Boolean.TRUE.equals(prod.getRequiresSerial()),
                            productUnitService.serialsForSaleItem(item.getId())
                    );
                })
                .toList();

        List<ShipmentEventResponseDto> events = eventRepository.findBySaleIdOrderByCreatedAtAsc(sale.getId())
                .stream()
                .map(event -> new ShipmentEventResponseDto(
                        event.getStatus(),
                        event.getMessage(),
                        event.getCreatedAt()
                ))
                .toList();

        String clientName = sale.getClientName();
        String clientDocument = sale.getClientDocument();
        String clientEmail = sale.getClientEmail();
        String clientPhone = null;

        if (sale.getUser() != null) {
            clientName = sale.getUser().getFirstName() + " " + sale.getUser().getLastName();
            clientDocument = sale.getUser().getDni();
            clientEmail = sale.getUser().getEmail();
            clientPhone = sale.getUser().getPhone();
        }

        OrderResponseDto response = new OrderResponseDto(
                sale.getId(),
                sale.getReceiptCode(),
                sale.getTotalAmount(),
                sale.getPaymentMethod(),
                sale.getStatus(),
                sale.getShippingCity(),
                sale.getShippingAddress(),
                sale.getShippingCost(),
                sale.getSaleDate(),
                sale.getEstimatedDelivery(),
                items,
                events,
                clientName,
                clientDocument,
                clientEmail,
                clientPhone
        );
        response.setShippingLatitude(sale.getShippingLatitude());
        response.setShippingLongitude(sale.getShippingLongitude());
        response.setDemoCardId(sale.getDemoCardId());
        response.setDemoCardLastFour(sale.getDemoCardLastFour());
        response.setDocumentType(sale.getDocumentType() != null ? sale.getDocumentType() : "BOLETA");
        return response;
    }
}
