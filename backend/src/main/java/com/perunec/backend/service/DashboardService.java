package com.perunec.backend.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.perunec.backend.dto.CriticalStockDto;
import com.perunec.backend.dto.DailySalesDto;
import com.perunec.backend.dto.DashboardResponseDto;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.SaleRepository;
import com.perunec.backend.repository.UserRepository;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public DashboardService(
            SaleRepository saleRepository,
            ProductRepository productRepository,
            UserRepository userRepository
    ) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    public DashboardResponseDto getDashboardStats() {
        LocalDateTime startOfToday = LocalDateTime.now().with(LocalTime.MIN);
        LocalDateTime endOfToday = LocalDateTime.now().with(LocalTime.MAX);

        // 1. Sales today
        List<Sale> todaySales = saleRepository.findBySaleDateAfter(startOfToday);
        BigDecimal todaySalesAmount = todaySales.stream()
                .map(Sale::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long todaySalesCount = todaySales.size();

        // 2. Totals
        long totalProducts = productRepository.count();
        long totalUsers = userRepository.count();

        // 3. Critical stock products
        List<CriticalStockDto> criticalStock = productRepository.findCriticalStock().stream()
                .limit(5) // limit to top 5 critical stock items for UI neatness
                .map(p -> new CriticalStockDto(p.getId(), p.getName(), p.getStock(), p.getMinimumStock()))
                .collect(Collectors.toList());

        // 4. Daily sales (last 7 days)
        List<DailySalesDto> dailySales = getDailySalesLast7Days();

        return new DashboardResponseDto(
                todaySalesAmount,
                todaySalesCount,
                totalProducts,
                totalUsers,
                criticalStock,
                dailySales
        );
    }

    private List<DailySalesDto> getDailySalesLast7Days() {
        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(6).with(LocalTime.MIN);
        List<Sale> sales = saleRepository.findBySaleDateAfter(sevenDaysAgo);

        // Group sales by date string "yyyy-MM-dd"
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Map<String, List<Sale>> groupedSales = sales.stream()
                .collect(Collectors.groupingBy(s -> s.getSaleDate().format(formatter)));

        List<DailySalesDto> result = new ArrayList<>();
        LocalDate today = LocalDate.now();

        // Generate entries for each of the last 7 days (including today)
        for (int i = 6; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            String dateStr = date.format(formatter);

            List<Sale> daySales = groupedSales.getOrDefault(dateStr, new ArrayList<>());
            BigDecimal amount = daySales.stream()
                    .map(Sale::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            long count = daySales.size();

            // Format date for UI display (e.g. "Jun 14" or "14/06")
            DateTimeFormatter displayFormatter = DateTimeFormatter.ofPattern("dd/MM");
            String displayDate = date.format(displayFormatter);

            result.add(new DailySalesDto(displayDate, amount, count));
        }

        return result;
    }
}
