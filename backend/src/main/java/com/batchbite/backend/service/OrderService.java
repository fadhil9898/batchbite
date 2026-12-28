package com.batchbite.backend.service;

import com.batchbite.backend.dto.OrderItemRequest;
import com.batchbite.backend.dto.OrderRequest;
import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.entity.*;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrderService {

    private final SalesOrderRepository orders;
    private final CustomerRepository customers;
    private final PoPeriodRepository periods;
    private final ProductRepository products;

    public OrderService(SalesOrderRepository orders, CustomerRepository customers,
                        PoPeriodRepository periods, ProductRepository products) {
        this.orders = orders;
        this.customers = customers;
        this.periods = periods;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> list(Long periodId, OrderStatus status, PaymentStatus paymentStatus,
                                    LocalDate from, LocalDate to, String q) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BusinessException("Tanggal awal tidak boleh setelah tanggal akhir");
        }
        String keyword = q.trim().toLowerCase(Locale.ROOT);
        return orders.findAll().stream()
                .filter(o -> periodId == null || o.getPeriod().getId().equals(periodId))
                .filter(o -> status == null || o.getStatus() == status)
                .filter(o -> paymentStatus == null || o.getPaymentStatus() == paymentStatus)
                .filter(o -> from == null || !o.getCreatedAt().toLocalDate().isBefore(from))
                .filter(o -> to == null || !o.getCreatedAt().toLocalDate().isAfter(to))
                .filter(o -> o.getCustomer().getName().toLowerCase(Locale.ROOT).contains(keyword))
                .sorted(Comparator.comparing(SalesOrder::getId).reversed())
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse get(Long id) {
        return OrderResponse.from(find(id));
    }

    public OrderResponse create(OrderRequest in) {
        SalesOrder order = new SalesOrder();
        order.setCustomer(activeCustomer(in.customerId()));
        order.setPeriod(openPeriod(in.periodId()));
        order.setNote(in.note());
        applyItems(order, in.items());
        return OrderResponse.from(orders.save(order));
    }

    public OrderResponse update(Long id, OrderRequest in) {
        SalesOrder order = findForUpdate(id);
        if (order.getStatus() != OrderStatus.BARU) {
            throw new BusinessException("Pesanan hanya bisa diubah saat berstatus BARU");
        }
        if (!order.getCustomer().getId().equals(in.customerId())) {
            order.setCustomer(activeCustomer(in.customerId()));
        }
        if (!order.getPeriod().getId().equals(in.periodId())) {
            order.setPeriod(openPeriod(in.periodId()));
        }
        order.setNote(in.note());
        applyItems(order, in.items());

        BigDecimal paid = order.getPaidAmount();
        if (order.getTotalAmount().compareTo(paid) < 0) {
            throw new BusinessException("Total pesanan tidak boleh lebih kecil dari pembayaran yang sudah masuk (Rp"
                    + paid.stripTrailingZeros().toPlainString() + ")");
        }

        order.setUpdatedAt(LocalDateTime.now());
        return OrderResponse.from(orders.saveAndFlush(order));
    }

    public OrderResponse changeStatus(Long id, OrderStatus next) {
        SalesOrder order = findForUpdate(id);
        OrderStatus current = order.getStatus();
        boolean allowed = switch (current) {
            case BARU -> next == OrderStatus.DIPRODUKSI || next == OrderStatus.DIBATALKAN;
            case DIPRODUKSI -> next == OrderStatus.SELESAI || next == OrderStatus.DIBATALKAN;
            case SELESAI, DIBATALKAN -> false;
        };
        if (!allowed) {
            throw new BusinessException("Status " + current + " tidak bisa diubah ke " + next);
        }
        if (next == OrderStatus.DIBATALKAN && order.getPaidAmount().signum() > 0) {
            throw new BusinessException("Pesanan sudah ada pembayaran. Batalkan pembayarannya dulu sebelum membatalkan pesanan");
        }
        if (next == OrderStatus.DIBATALKAN && order.hasPendingProof()) {
            throw new BusinessException("Ada bukti bayar yang menunggu diperiksa. Terima atau tolak bukti itu dulu");
        }
        order.setStatus(next);
        order.setUpdatedAt(LocalDateTime.now());
        return OrderResponse.from(order);
    }

    // Produk lama tetap harga lama, produk baru pakai harga sekarang
    private void applyItems(SalesOrder order, List<OrderItemRequest> requests) {
        Set<Long> ids = new HashSet<>();
        for (OrderItemRequest r : requests) {
            if (!ids.add(r.productId())) {
                throw new BusinessException("Produk yang sama tidak boleh ditulis dua kali");
            }
        }

        Map<Long, OrderItem> existing = order.getItems().stream()
                .collect(Collectors.toMap(i -> i.getProduct().getId(), Function.identity()));
        order.getItems().removeIf(i -> !ids.contains(i.getProduct().getId()));

        for (OrderItemRequest r : requests) {
            OrderItem item = existing.get(r.productId());
            if (item == null) {
                item = new OrderItem(order, activeProduct(r.productId()));
                order.getItems().add(item);
            }
            item.setQuantity(r.quantity());
        }

        order.setTotalAmount(order.getItems().stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    private SalesOrder find(Long id) {
        return orders.findById(id)
                .orElseThrow(() -> new NotFoundException("Pesanan tidak ditemukan"));
    }

    private SalesOrder findForUpdate(Long id) {
        return orders.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Pesanan tidak ditemukan"));
    }

    private Customer activeCustomer(Long id) {
        Customer c = customers.findById(id)
                .orElseThrow(() -> new NotFoundException("Pelanggan tidak ditemukan"));
        if (!c.isActive()) {
            throw new BusinessException("Pelanggan sudah nonaktif");
        }
        return c;
    }

    private PoPeriod openPeriod(Long id) {
        PoPeriod p = periods.findById(id)
                .orElseThrow(() -> new NotFoundException("Periode PO tidak ditemukan"));
        if (p.getStatus() != PeriodStatus.OPEN) {
            throw new BusinessException("Periode PO sudah ditutup");
        }
        return p;
    }

    private Product activeProduct(Long id) {
        Product p = products.findById(id)
                .orElseThrow(() -> new NotFoundException("Produk tidak ditemukan"));
        if (!p.isActive()) {
            throw new BusinessException("Produk " + p.getName() + " sudah nonaktif");
        }
        return p;
    }
}