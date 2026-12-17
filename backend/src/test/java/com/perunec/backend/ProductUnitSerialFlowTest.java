package com.perunec.backend;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.perunec.backend.dto.CartItemRequestDto;
import com.perunec.backend.dto.CheckoutRequestDto;
import com.perunec.backend.dto.ClaimRequestDto;
import com.perunec.backend.dto.ClaimResponseDto;
import com.perunec.backend.dto.OrderResponseDto;
import com.perunec.backend.dto.ProductCreateRequestDto;
import com.perunec.backend.dto.ProductResponseDto;
import com.perunec.backend.dto.ProductUnitResponseDto;
import com.perunec.backend.dto.SaleRequestDto;
import com.perunec.backend.dto.SaleRequestItemDto;
import com.perunec.backend.dto.SaleResponseDto;
import com.perunec.backend.dto.SupplierOrderItemReceiptDto;
import com.perunec.backend.dto.SupplierOrderReceiptDto;
import com.perunec.backend.dto.SupplierOrderRequestDto;
import com.perunec.backend.dto.SupplierOrderRequestItemDto;
import com.perunec.backend.dto.SupplierOrderResponseDto;
import com.perunec.backend.entity.Brand;
import com.perunec.backend.entity.Category;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.Role;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.SaleItem;
import com.perunec.backend.entity.Supplier;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.BrandRepository;
import com.perunec.backend.repository.CategoryRepository;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.RoleRepository;
import com.perunec.backend.repository.SaleRepository;
import com.perunec.backend.repository.SupplierRepository;
import com.perunec.backend.repository.UserRepository;
import com.perunec.backend.service.ClaimService;
import com.perunec.backend.service.OrderService;
import com.perunec.backend.service.ProductService;
import com.perunec.backend.service.ProductUnitService;
import com.perunec.backend.service.SaleService;
import com.perunec.backend.service.SupplierOrderService;

@SpringBootTest
@Transactional
class ProductUnitSerialFlowTest {

    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private BrandRepository brandRepository;
    @Autowired
    private SupplierRepository supplierRepository;
    @Autowired
    private ProductRepository productRepository;
    @Autowired
    private SaleRepository saleRepository;
    @Autowired
    private RoleRepository roleRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ProductService productService;
    @Autowired
    private ProductUnitService productUnitService;
    @Autowired
    private SupplierOrderService supplierOrderService;
    @Autowired
    private SaleService saleService;
    @Autowired
    private OrderService orderService;
    @Autowired
    private ClaimService claimService;

    @Test
    void fullSerialTraceabilityFromSupplierReceiptToSaleClaimAndRma() {
        String tag = String.valueOf(System.nanoTime());

        Category cat = new Category();
        cat.setName("Cat-SN-" + tag);
        cat.setActive(true);
        cat = categoryRepository.save(cat);

        Brand brand = new Brand();
        brand.setName("Brand-SN-" + tag);
        brand.setActive(true);
        brand = brandRepository.save(brand);

        Supplier supplier = new Supplier();
        supplier.setBusinessName("Proveedor SN SAC " + tag);
        supplier.setActive(true);
        supplier = supplierRepository.save(supplier);

        ProductCreateRequestDto prodDto = new ProductCreateRequestDto();
        prodDto.setName("Laptop Gamer SN Test " + tag);
        prodDto.setDescription("Laptop con trazabilidad S/N");
        prodDto.setSku("SKU-SN-" + tag);
        prodDto.setFactoryCode("MPN-SN-" + tag);
        prodDto.setSalePrice(new BigDecimal("2500.00"));
        prodDto.setCostPrice(new BigDecimal("2000.00"));
        prodDto.setStock(0);
        prodDto.setMinimumStock(1);
        prodDto.setCategoryId(cat.getId());
        prodDto.setBrandId(brand.getId());
        prodDto.setSupplierId(supplier.getId());
        prodDto.setRequiresSerial(true);

        ProductResponseDto createdProduct = productService.create(prodDto, null, null);
        assertTrue(Boolean.TRUE.equals(createdProduct.getRequiresSerial()));

        // 1. Receive valid order with 2 distinct S/Ns
        SupplierOrderRequestItemDto orderItemReq = new SupplierOrderRequestItemDto();
        orderItemReq.setProductId(createdProduct.getId());
        orderItemReq.setQuantityRequested(2);

        SupplierOrderRequestDto orderReq = new SupplierOrderRequestDto();
        orderReq.setSupplierId(supplier.getId());
        orderReq.setItems(List.of(orderItemReq));

        SupplierOrderResponseDto supplierOrder = supplierOrderService.createSupplierOrder(orderReq);
        Long orderItemId = supplierOrder.getItems().get(0).getId();

        String sn1 = "SN-" + tag + "-01";
        String sn2 = "SN-" + tag + "-02";

        SupplierOrderItemReceiptDto goodReceiptItem = new SupplierOrderItemReceiptDto();
        goodReceiptItem.setItemId(orderItemId);
        goodReceiptItem.setQuantityReceived(2);
        goodReceiptItem.setSerialNumbers(List.of(sn1, sn2));

        SupplierOrderReceiptDto goodReceipt = new SupplierOrderReceiptDto();
        goodReceipt.setStatus("RECIBIDO_CONFORME");
        goodReceipt.setItems(List.of(goodReceiptItem));

        SupplierOrderResponseDto receivedOrder = supplierOrderService.receiveSupplierOrder(supplierOrder.getId(), goodReceipt);
        assertEquals(List.of(sn1, sn2), receivedOrder.getItems().get(0).getSerialNumbers());
        assertEquals(2, productUnitService.listAvailableByProduct(createdProduct.getId()).size());

        // 3. POS Sale #1 assigns sn1
        SaleRequestItemDto sale1Item = new SaleRequestItemDto();
        sale1Item.setProductId(createdProduct.getId());
        sale1Item.setQuantity(1);
        sale1Item.setSerialNumbers(List.of(sn1));

        SaleRequestDto sale1Req = new SaleRequestDto();
        sale1Req.setItems(List.of(sale1Item));
        sale1Req.setClientName("Cliente Uno");

        SaleResponseDto sale1 = saleService.createSale(sale1Req);
        assertEquals(List.of(sn1), sale1.getItems().get(0).getSerialNumbers());
        assertEquals(1, productUnitService.listAvailableByProduct(createdProduct.getId()).size());

        // 4. Online Order prepared by warehouse assigns sn2
        Product entityProd = productRepository.findById(createdProduct.getId()).orElseThrow();
        entityProd.setStock(entityProd.getStock() - 1);
        productRepository.save(entityProd);

        Sale onlineOrder = new Sale();
        onlineOrder.setTotalAmount(new BigDecimal("2500.00"));
        onlineOrder.setPaymentMethod("TARJETA");
        onlineOrder.setSaleDate(LocalDateTime.now());
        onlineOrder.setStatus("RECIBIDO");
        onlineOrder.setShippingCity("Chiclayo");
        onlineOrder.setShippingAddress("Av. Balta 100");
        onlineOrder.setClientName("Cliente Online");

        SaleItem onlineItem = new SaleItem();
        onlineItem.setSale(onlineOrder);
        onlineItem.setProduct(entityProd);
        onlineItem.setProductName(entityProd.getName());
        onlineItem.setQuantity(1);
        onlineItem.setUnitPrice(entityProd.getSalePrice());
        onlineItem.setAmount(entityProd.getSalePrice());
        onlineOrder.setItems(new ArrayList<>(List.of(onlineItem)));
        Sale savedOnline = saleRepository.save(onlineOrder);

        OrderResponseDto preparedOrder = orderService.updateStatus(
                savedOnline.getId(),
                "PREPARADO",
                Map.of(createdProduct.getId(), List.of(sn2))
        );
        assertEquals("PREPARADO", preparedOrder.getItems().get(0).getSerialNumbers().size() == 1 ? preparedOrder.getStatus() : "");
        assertEquals(List.of(sn2), preparedOrder.getItems().get(0).getSerialNumbers());
        assertEquals(0, productUnitService.listAvailableByProduct(createdProduct.getId()).size());

        // 5. Claims per unique S/N (even for same SKU): sn2 on sale1 rejected; sn1 on sale1 + sn2 on online sale succeed
        ClaimRequestDto wrongSaleClaim = new ClaimRequestDto();
        wrongSaleClaim.setSaleId(sale1.getId());
        wrongSaleClaim.setProductSku(createdProduct.getSku());
        wrongSaleClaim.setSerialNumber(sn2);
        wrongSaleClaim.setReason("Prueba cruce");
        assertThrows(IllegalArgumentException.class, () -> claimService.createClaim(wrongSaleClaim));

        ClaimRequestDto claim1Req = new ClaimRequestDto();
        claim1Req.setSaleId(sale1.getId());
        claim1Req.setProductSku(createdProduct.getSku());
        claim1Req.setSerialNumber(sn1);
        claim1Req.setReason("No enciende pantalla");
        ClaimResponseDto claim1 = claimService.createClaim(claim1Req);
        assertEquals(sn1, claim1.getSerialNumber());
        assertEquals(supplierOrder.getId(), claim1.getSupplierOrderId());
        assertEquals(supplier.getBusinessName(), claim1.getSupplierName());

        // Duplicate active claim on sn1 blocked
        assertThrows(IllegalStateException.class, () -> claimService.createClaim(claim1Req));

        // Claim on sn2 in second sale succeeds independently
        ClaimRequestDto claim2Req = new ClaimRequestDto();
        claim2Req.setSaleId(savedOnline.getId());
        claim2Req.setProductSku(createdProduct.getSku());
        claim2Req.setSerialNumber(sn2);
        claim2Req.setReason("Devolucion caja sellada");
        ClaimResponseDto claim2 = claimService.createClaim(claim2Req);
        assertEquals(sn2, claim2.getSerialNumber());

        // 6. Approve claim1 -> SUPPLIER_RMA; claim2 -> RESTOCK
        ClaimResponseDto approvedRma = claimService.updateClaimStatus(
                claim1.getId(), "APROBADO", "Servicio Técnico / Garantía", "SUPPLIER_RMA"
        );
        assertEquals("EN_GARANTIA_PROVEEDOR", approvedRma.getUnitStatus());
        ProductUnitResponseDto lookup1 = productUnitService.lookupBySerial(sn1);
        assertEquals("EN_GARANTIA_PROVEEDOR", lookup1.status());
        assertEquals(supplier.getBusinessName(), lookup1.supplierName());
        assertEquals(0, productRepository.findById(createdProduct.getId()).orElseThrow().getStock());

        ClaimResponseDto approvedRestock = claimService.updateClaimStatus(
                claim2.getId(), "APROBADO", "Devolución de dinero", "RESTOCK"
        );
        assertEquals("DISPONIBLE", approvedRestock.getUnitStatus());
        assertEquals(1, productRepository.findById(createdProduct.getId()).orElseThrow().getStock());
    }

    @Test
    void rejectsMissingSerialsOnSupplierReceipt() {
        String tag = String.valueOf(System.nanoTime());

        Category cat = new Category();
        cat.setName("Cat-Err-" + tag);
        cat.setActive(true);
        cat = categoryRepository.save(cat);

        Brand brand = new Brand();
        brand.setName("Brand-Err-" + tag);
        brand.setActive(true);
        brand = brandRepository.save(brand);

        Supplier supplier = new Supplier();
        supplier.setBusinessName("Prov Err " + tag);
        supplier.setActive(true);
        supplier = supplierRepository.save(supplier);

        ProductCreateRequestDto prodDto = new ProductCreateRequestDto();
        prodDto.setName("RAM SN Test " + tag);
        prodDto.setSku("SKU-ERR-" + tag);
        prodDto.setSalePrice(new BigDecimal("180.00"));
        prodDto.setCostPrice(new BigDecimal("120.00"));
        prodDto.setStock(0);
        prodDto.setMinimumStock(1);
        prodDto.setCategoryId(cat.getId());
        prodDto.setBrandId(brand.getId());
        prodDto.setSupplierId(supplier.getId());
        prodDto.setRequiresSerial(true);
        ProductResponseDto prod = productService.create(prodDto, null, null);

        SupplierOrderRequestItemDto itemReq = new SupplierOrderRequestItemDto();
        itemReq.setProductId(prod.getId());
        itemReq.setQuantityRequested(2);
        SupplierOrderRequestDto orderReq = new SupplierOrderRequestDto();
        orderReq.setSupplierId(supplier.getId());
        orderReq.setItems(List.of(itemReq));
        SupplierOrderResponseDto order = supplierOrderService.createSupplierOrder(orderReq);

        SupplierOrderItemReceiptDto badReceiptItem = new SupplierOrderItemReceiptDto();
        badReceiptItem.setItemId(order.getItems().get(0).getId());
        badReceiptItem.setQuantityReceived(2);
        badReceiptItem.setSerialNumbers(List.of("SN-ONLY-ONE-" + tag));
        SupplierOrderReceiptDto badReceipt = new SupplierOrderReceiptDto();
        badReceipt.setStatus("RECIBIDO_CONFORME");
        badReceipt.setItems(List.of(badReceiptItem));

        assertThrows(IllegalArgumentException.class,
                () -> supplierOrderService.receiveSupplierOrder(order.getId(), badReceipt));
    }

    @Test
    void rejectsSellingAlreadySoldSerialUnit() {
        String tag = String.valueOf(System.nanoTime());

        Category cat = new Category();
        cat.setName("Cat-Dup-" + tag);
        cat.setActive(true);
        cat = categoryRepository.save(cat);

        Brand brand = new Brand();
        brand.setName("Brand-Dup-" + tag);
        brand.setActive(true);
        brand = brandRepository.save(brand);

        Supplier supplier = new Supplier();
        supplier.setBusinessName("Prov Dup " + tag);
        supplier.setActive(true);
        supplier = supplierRepository.save(supplier);

        ProductCreateRequestDto prodDto = new ProductCreateRequestDto();
        prodDto.setName("Laptop Dup Test " + tag);
        prodDto.setSku("SKU-DUP-" + tag);
        prodDto.setSalePrice(new BigDecimal("2200.00"));
        prodDto.setCostPrice(new BigDecimal("1700.00"));
        prodDto.setStock(0);
        prodDto.setMinimumStock(1);
        prodDto.setCategoryId(cat.getId());
        prodDto.setBrandId(brand.getId());
        prodDto.setSupplierId(supplier.getId());
        prodDto.setRequiresSerial(true);
        ProductResponseDto prod = productService.create(prodDto, null, null);

        String sn1 = "SN-DUP-" + tag + "-01";
        String sn2 = "SN-DUP-" + tag + "-02";
        productUnitService.registerUnits(prod.getId(), List.of(sn1, sn2), "Ingreso manual", true);

        SaleRequestItemDto sale1Item = new SaleRequestItemDto();
        sale1Item.setProductId(prod.getId());
        sale1Item.setQuantity(1);
        sale1Item.setSerialNumbers(List.of(sn1));
        SaleRequestDto sale1Req = new SaleRequestDto();
        sale1Req.setItems(List.of(sale1Item));
        saleService.createSale(sale1Req);

        SaleRequestItemDto dupItem = new SaleRequestItemDto();
        dupItem.setProductId(prod.getId());
        dupItem.setQuantity(1);
        dupItem.setSerialNumbers(List.of(sn1));
        SaleRequestDto dupReq = new SaleRequestDto();
        dupReq.setItems(List.of(dupItem));
        assertThrows(IllegalArgumentException.class, () -> saleService.createSale(dupReq));
    }

    @Test
    void enforcesSerialOnPreparedOrderAndRegistersInitialAndInlineSerials() {
        String tag = String.valueOf(System.nanoTime());

        Category cat = new Category();
        cat.setName("Cat-Prep-" + tag);
        cat.setActive(true);
        cat = categoryRepository.save(cat);

        Brand brand = new Brand();
        brand.setName("Brand-Prep-" + tag);
        brand.setActive(true);
        brand = brandRepository.save(brand);

        Supplier supplier = new Supplier();
        supplier.setBusinessName("Prov Prep " + tag);
        supplier.setActive(true);
        supplier = supplierRepository.save(supplier);

        // Create product with stock=2 and initialSerialNumbers
        ProductCreateRequestDto prodDto = new ProductCreateRequestDto();
        prodDto.setName("Monitor Test " + tag);
        prodDto.setSku("SKU-MON-" + tag);
        prodDto.setSalePrice(new BigDecimal("900.00"));
        prodDto.setCostPrice(new BigDecimal("700.00"));
        prodDto.setStock(2);
        prodDto.setMinimumStock(1);
        prodDto.setCategoryId(cat.getId());
        prodDto.setBrandId(brand.getId());
        prodDto.setSupplierId(supplier.getId());
        prodDto.setRequiresSerial(true);
        prodDto.setInitialSerialNumbers(List.of("SN-MON-" + tag + "-01", "SN-MON-" + tag + "-02"));

        ProductResponseDto prod = productService.create(prodDto, null, null);
        assertEquals(2, productUnitService.listAvailableByProduct(prod.getId()).size());

        // Create second product with legacy stock (no pre-registered units) and test strict PREPARADO + inline box S/N
        ProductCreateRequestDto legacyDto = new ProductCreateRequestDto();
        legacyDto.setName("Teclado Legacy " + tag);
        legacyDto.setSku("SKU-KEY-" + tag);
        legacyDto.setSalePrice(new BigDecimal("250.00"));
        legacyDto.setCostPrice(new BigDecimal("180.00"));
        legacyDto.setStock(0);
        legacyDto.setMinimumStock(1);
        legacyDto.setCategoryId(cat.getId());
        legacyDto.setBrandId(brand.getId());
        legacyDto.setSupplierId(supplier.getId());
        legacyDto.setRequiresSerial(true);
        ProductResponseDto legacyProd = productService.create(legacyDto, null, null);
        Product legacyEntity = productRepository.findById(legacyProd.getId()).orElseThrow();

        Sale online = new Sale();
        online.setTotalAmount(new BigDecimal("250.00"));
        online.setPaymentMethod("yape");
        online.setSaleDate(LocalDateTime.now());
        online.setStatus("RECIBIDO");
        online.setShippingCity("Chiclayo");
        online.setShippingAddress("Av. Test 10");

        SaleItem item = new SaleItem();
        item.setSale(online);
        item.setProduct(legacyEntity);
        item.setProductName(legacyEntity.getName());
        item.setQuantity(1);
        item.setUnitPrice(legacyEntity.getSalePrice());
        item.setAmount(legacyEntity.getSalePrice());
        online.setItems(new ArrayList<>(List.of(item)));
        Sale savedOnline = saleRepository.save(online);

        // Missing serials must fail even when product_units had 0 rows
        assertThrows(IllegalArgumentException.class,
                () -> orderService.updateStatus(savedOnline.getId(), "PREPARADO", null));

        // Passing box S/N directly in PREPARADO registers unit on the fly as VENDIDO
        String inlineSerial = "SN-BOX-" + tag + "-01";
        OrderResponseDto prepared = orderService.updateStatus(
                savedOnline.getId(),
                "PREPARADO",
                Map.of(legacyProd.getId(), List.of(inlineSerial))
        );
        assertEquals("PREPARADO", prepared.getStatus());
        assertEquals(List.of(inlineSerial), prepared.getItems().get(0).getSerialNumbers());
        assertEquals("VENDIDO", productUnitService.lookupBySerial(inlineSerial).status());
    }

    @Test
    void checkoutUsesProductShippingCostAndEffectiveDiscountPrice() {
        String tag = String.valueOf(System.nanoTime());

        Category cat = new Category();
        cat.setName("Cat-Calc-" + tag);
        cat.setActive(true);
        cat = categoryRepository.save(cat);

        Brand brand = new Brand();
        brand.setName("Brand-Calc-" + tag);
        brand.setActive(true);
        brand = brandRepository.save(brand);

        Supplier supplier = new Supplier();
        supplier.setBusinessName("Prov Calc " + tag);
        supplier.setActive(true);
        supplier = supplierRepository.save(supplier);

        Role role = roleRepository.findAll().get(0);
        User buyer = new User();
        buyer.setFirstName("Buyer");
        buyer.setLastName("Calc");
        buyer.setEmail("buyer-" + tag + "@perunec.pe");
        buyer.setPasswordHash("hash");
        buyer.setActive(true);
        buyer.setRole(role);
        buyer = userRepository.save(buyer);

        // Product 1: S/ 160.00 + S/ 11.00 shipping = S/ 171.00
        ProductCreateRequestDto mouseDto = new ProductCreateRequestDto();
        mouseDto.setName("Mouse Calc " + tag);
        mouseDto.setSku("SKU-MC-" + tag);
        mouseDto.setSalePrice(new BigDecimal("160.00"));
        mouseDto.setCostPrice(new BigDecimal("100.00"));
        mouseDto.setStock(3);
        mouseDto.setMinimumStock(1);
        mouseDto.setCategoryId(cat.getId());
        mouseDto.setBrandId(brand.getId());
        mouseDto.setSupplierId(supplier.getId());
        mouseDto.setFreeShipping(false);
        mouseDto.setShippingCost(new BigDecimal("11.00"));
        mouseDto.setRequiresSerial(false);
        ProductResponseDto mouse = productService.create(mouseDto, null, null);

        // Product 2: S/ 2400.00 with 10% discount (= S/ 2160.00) + freeShipping=true -> S/ 0.00 shipping
        ProductCreateRequestDto laptopDto = new ProductCreateRequestDto();
        laptopDto.setName("Laptop Calc " + tag);
        laptopDto.setSku("SKU-LC-" + tag);
        laptopDto.setSalePrice(new BigDecimal("2400.00"));
        laptopDto.setCostPrice(new BigDecimal("2000.00"));
        laptopDto.setStock(2);
        laptopDto.setMinimumStock(1);
        laptopDto.setCategoryId(cat.getId());
        laptopDto.setBrandId(brand.getId());
        laptopDto.setSupplierId(supplier.getId());
        laptopDto.setDiscountPercent(10);
        laptopDto.setFreeShipping(true);
        laptopDto.setShippingCost(new BigDecimal("50.00"));
        laptopDto.setRequiresSerial(false);
        ProductResponseDto laptop = productService.create(laptopDto, null, null);

        CartItemRequestDto mouseItem = new CartItemRequestDto();
        mouseItem.setProductId(mouse.getId());
        mouseItem.setQuantity(1);

        CheckoutRequestDto checkoutMouse = new CheckoutRequestDto();
        checkoutMouse.setItems(List.of(mouseItem));
        checkoutMouse.setPaymentMethod("yape");
        checkoutMouse.setShippingCity("Chiclayo");
        checkoutMouse.setShippingAddress("Pedro Ruiz 1400");

        OrderResponseDto mouseOrder = orderService.checkout(buyer.getEmail(), checkoutMouse);
        assertEquals(0, new BigDecimal("11.00").compareTo(mouseOrder.getShippingCost()));
        assertEquals(0, new BigDecimal("171.00").compareTo(mouseOrder.getTotalAmount()));
        assertEquals(0, new BigDecimal("160.00").compareTo(mouseOrder.getItems().get(0).getUnitPrice()));

        CartItemRequestDto laptopItem = new CartItemRequestDto();
        laptopItem.setProductId(laptop.getId());
        laptopItem.setQuantity(1);

        CheckoutRequestDto checkoutLaptop = new CheckoutRequestDto();
        checkoutLaptop.setItems(List.of(laptopItem));
        checkoutLaptop.setPaymentMethod("yape");
        checkoutLaptop.setShippingCity("Lima");
        checkoutLaptop.setShippingAddress("Av. Arequipa 100");

        OrderResponseDto laptopOrder = orderService.checkout(buyer.getEmail(), checkoutLaptop);
        assertEquals(0, BigDecimal.ZERO.compareTo(laptopOrder.getShippingCost()));
        assertEquals(0, new BigDecimal("2160.00").compareTo(laptopOrder.getItems().get(0).getUnitPrice()));
        assertEquals(0, new BigDecimal("2160.00").compareTo(laptopOrder.getTotalAmount()));
    }
}
