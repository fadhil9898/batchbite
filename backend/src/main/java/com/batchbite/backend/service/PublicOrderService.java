package com.batchbite.backend.service;

import com.batchbite.backend.dto.*;
import com.batchbite.backend.entity.*;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.CustomerRepository;
import com.batchbite.backend.repository.PoPeriodRepository;
import com.batchbite.backend.repository.ProductRepository;
import com.batchbite.backend.repository.SalesOrderRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

// Dipakai halaman pelanggan tanpa login. Jangan mengembalikan data pelanggan lain dari sini.
@Service
@Transactional
public class PublicOrderService {

    private final PoPeriodRepository periods;
    private final ProductRepository products;
    private final CustomerRepository customers;
    private final SalesOrderRepository orders;
    private final OrderService orderService;
    private final PaymentProofService proofService;

    public PublicOrderService(PoPeriodRepository periods, ProductRepository products,
                              CustomerRepository customers, SalesOrderRepository orders,
                              OrderService orderService, PaymentProofService proofService) {
        this.periods = periods;
        this.products = products;
        this.customers = customers;
        this.orders = orders;
        this.orderService = orderService;
        this.proofService = proofService;
    }

    @Transactional(readOnly = true)
    public OrderFormResponse form() {
        List<PoPeriod> all = periods.findAll(Sort.by(Sort.Direction.DESC, "id"));
        PoPeriod current = all.stream().filter(PublicOrderService::acceptsOrders).findFirst().orElse(null);
        if (current != null) {
            List<OrderFormResponse.Item> items = products.findByNameContainingIgnoreCaseAndActiveTrue("").stream()
                    .map(p -> new OrderFormResponse.Item(p.getId(), p.getName(), p.getPrice(), p.getUnit()))
                    .toList();
            return new OrderFormResponse(true, toResponse(current), items);
        }

        // Sedang tutup: beri tahu periode berikutnya kalau sudah dijadwalkan
        LocalDate today = LocalDate.now();
        PoPeriod next = all.stream()
                .filter(p -> p.getStatus() == PeriodStatus.OPEN && p.getOpenDate().isAfter(today))
                .min(Comparator.comparing(PoPeriod::getOpenDate))
                .orElse(null);
        return new OrderFormResponse(false, next == null ? null : toResponse(next), List.of());
    }

    public PublicOrderResponse order(PublicOrderRequest in, byte[] photo) {
        // Periode dikunci lebih dulu, supaya dua kiriman bersamaan tidak membuat pelanggan yang sama dua kali
        PoPeriod period = periods.findByIdForUpdate(in.periodId())
                .orElseThrow(() -> new NotFoundException("Periode PO tidak ditemukan"));
        if (!acceptsOrders(period)) {
            throw new BusinessException("Pemesanan periode ini sudah ditutup");
        }

        String name = in.name().trim();
        Customer customer = customerFor(name, in.contact().trim());
        // Nama di data pelanggan tidak diubah dari halaman publik, jadi nama yang berbeda dicatat di pesanan
        String note = customer.getName().trim().equalsIgnoreCase(name) ? null : "Dipesan atas nama " + name;

        Long orderId = orderService.create(
                new OrderRequest(customer.getId(), period.getId(), note, in.items())).id();
        SalesOrder order = orders.getReferenceById(orderId);

        BigDecimal total = order.getTotalAmount();
        if (total.signum() <= 0) {
            throw new BusinessException("Total pesanan harus lebih dari 0");
        }
        BigDecimal amount = in.downPayment()
                ? total.divide(BigDecimal.valueOf(2), 0, RoundingMode.CEILING).min(total)
                : total;
        proofService.submit(order, amount, photo);
        return new PublicOrderResponse(orderId, total, amount);
    }

    @Transactional(readOnly = true)
    public RepaymentResponse lookup(RepaymentRequest in) {
        SalesOrder order = payable(orders.findByRepaymentCode(code(in)).orElse(null), in);
        List<PaymentProof> proofs = order.getProofs();
        String reason = proofs.isEmpty() ? null : proofs.get(proofs.size() - 1).getRejectReason();
        return new RepaymentResponse(order.getId(), order.getCustomer().getName(),
                order.getItems().stream()
                        .map(i -> new RepaymentResponse.Item(i.getProduct().getName(), i.getQuantity()))
                        .toList(),
                order.getTotalAmount(), order.getRemainingAmount(), reason);
    }

    public void repay(RepaymentRequest in, byte[] photo) {
        SalesOrder order = payable(orders.findByRepaymentCodeForUpdate(code(in)).orElse(null), in);
        proofService.submit(order, order.getRemainingAmount(), photo);
    }

    private static SalesOrder payable(SalesOrder order, RepaymentRequest in) {
        if (order == null || !digits(order.getCustomer().getContact()).equals(digits(in.contact()))) {
            throw new BusinessException("Kode dan nomor kontak tidak cocok");
        }
        if (order.getStatus() == OrderStatus.DIBATALKAN) {
            throw new BusinessException("Pesanan ini sudah dibatalkan");
        }
        if (order.getRemainingAmount().signum() <= 0) {
            throw new BusinessException("Pesanan ini sudah lunas");
        }
        if (order.hasPendingProof()) {
            throw new BusinessException("Bukti baru sudah terkirim dan sedang diperiksa");
        }
        return order;
    }

    private Customer customerFor(String name, String contact) {
        String digits = digits(contact);
        if (digits.length() < 9 || digits.length() > 15) {
            throw new BusinessException("Isi nomor kontak yang valid");
        }
        Customer existing = customers.findAll().stream()
                .filter(c -> digits(c.getContact()).equals(digits))
                .max(Comparator.comparing(Customer::isActive))
                .orElse(null);
        if (existing == null) {
            Customer customer = new Customer();
            customer.setName(name);
            customer.setContact(contact);
            return customers.save(customer);
        }
        if (!existing.isActive()) {
            throw new BusinessException("Nomor kontak ini belum bisa dipakai memesan. Hubungi Cireng 94 Naga");
        }
        return existing;
    }

    private static boolean acceptsOrders(PoPeriod p) {
        LocalDate today = LocalDate.now();
        return p.getStatus() == PeriodStatus.OPEN
                && !today.isBefore(p.getOpenDate()) && !today.isAfter(p.getCloseDate());
    }

    private static OrderFormResponse.Period toResponse(PoPeriod p) {
        return new OrderFormResponse.Period(p.getId(), p.getName(), p.getOpenDate(), p.getCloseDate());
    }

    private static String code(RepaymentRequest in) {
        return in.code().trim().toUpperCase(Locale.ROOT);
    }

    // 0812-3456, +62 812 3456, dan 08123456 dianggap kontak yang sama
    private static String digits(String contact) {
        return contact.replaceAll("\\D", "").replaceFirst("^62", "0");
    }
}
