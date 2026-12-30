package com.batchbite.backend.service;

import com.batchbite.backend.dto.MyOrderRequest;
import com.batchbite.backend.dto.MyOrderResponse;
import com.batchbite.backend.dto.OrderRequest;
import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.dto.ProofResponse;
import com.batchbite.backend.entity.Customer;
import com.batchbite.backend.entity.OrderStatus;
import com.batchbite.backend.entity.PaymentProof;
import com.batchbite.backend.entity.PeriodStatus;
import com.batchbite.backend.entity.PoPeriod;
import com.batchbite.backend.entity.ProofStatus;
import com.batchbite.backend.entity.SalesOrder;
import com.batchbite.backend.entity.User;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.PaymentProofRepository;
import com.batchbite.backend.repository.PoPeriodRepository;
import com.batchbite.backend.repository.SalesOrderRepository;
import com.batchbite.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class PortalService {

    private final UserRepository users;
    private final SalesOrderRepository orders;
    private final PoPeriodRepository periods;
    private final PaymentProofRepository proofs;
    private final OrderService orderService;
    private final ProofService proofService;

    public PortalService(UserRepository users, SalesOrderRepository orders,
                         PoPeriodRepository periods, PaymentProofRepository proofs,
                         OrderService orderService, ProofService proofService) {
        this.users = users;
        this.orders = orders;
        this.periods = periods;
        this.proofs = proofs;
        this.orderService = orderService;
        this.proofService = proofService;
    }

    @Transactional(readOnly = true)
    public List<MyOrderResponse> myOrders(String username) {
        Customer customer = customerOf(username);

        return orders.findAll().stream()
                .filter(o -> o.getCustomer().getId().equals(customer.getId()))
                .sorted(Comparator.comparing(SalesOrder::getId).reversed())
                .map(o -> new MyOrderResponse(
                        OrderResponse.from(o),
                        proofService.listForOrder(o.getId())
                ))
                .toList();
    }

    public MyOrderResponse createOrder(String username, MyOrderRequest in) {
        Customer customer = customerOf(username);
        Long periodId = in.periodId() != null
                ? in.periodId()
                : newestOpenPeriodId();

        requireWithinDates(periodId);

        OrderResponse created = orderService.create(
                new OrderRequest(
                        customer.getId(),
                        periodId,
                        in.note(),
                        in.items()
                )
        );

        return new MyOrderResponse(created, List.of());
    }

    // Pesanan dikunci sejak awal, supaya pembatalan dan unggah bukti yang bersamaan tidak saling lolos
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public MyOrderResponse cancel(String username, Long orderId) {
        SalesOrder order = ownedOrder(username, orderId);

        if (order.getStatus() != OrderStatus.BARU) {
            throw new BusinessException(
                    "Pesanan hanya bisa dibatalkan saat masih BARU"
            );
        }

        // Pesanan yang sudah memiliki pembayaran tidak bisa dibatalkan pelanggan.
        if (order.getPaidAmount().signum() > 0) {
            throw new BusinessException(
                    "Pesanan yang sudah ada pembayaran tidak bisa dibatalkan sendiri. Hubungi penjual"
            );
        }

        if (proofs.existsByOrderIdAndStatus(
                orderId,
                ProofStatus.MENUNGGU
        )) {
            throw new BusinessException(
                    "Masih ada bukti bayar yang menunggu verifikasi"
            );
        }

        OrderResponse cancelled = orderService.changeStatus(
                orderId,
                OrderStatus.DIBATALKAN
        );

        return new MyOrderResponse(
                cancelled,
                proofService.listForOrder(orderId)
        );
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ProofResponse submitProof(String username, Long orderId,
                                     BigDecimal amount, String note,
                                     MultipartFile image) {
        ownedOrder(username, orderId);
        return proofService.submit(orderId, amount, note, image);
    }

    @Transactional(readOnly = true)
    public ProofService.ImageData myProofImage(String username, Long proofId) {
        Customer customer = customerOf(username);

        PaymentProof proof = proofs.findById(proofId)
                .filter(p -> p.getOrder().getCustomer().getId()
                        .equals(customer.getId()))
                .orElseThrow(() -> new NotFoundException(
                        "Bukti bayar tidak ditemukan"
                ));

        return proofService.image(proof.getId());
    }

    // Pesanan milik orang lain dijawab "tidak ditemukan", bukan "dilarang".
    private SalesOrder ownedOrder(String username, Long orderId) {
        Customer customer = customerOf(username);

        return orders.findByIdForUpdate(orderId)
                .filter(o -> o.getCustomer().getId().equals(customer.getId()))
                .orElseThrow(() -> new NotFoundException(
                        "Pesanan tidak ditemukan"
                ));
    }

    private Customer customerOf(String username) {
        User user = users.findByUsername(username)
                .orElseThrow(() -> new NotFoundException(
                        "Akun tidak ditemukan"
                ));

        if (!user.isActive()) {
            throw new BusinessException("Akun tidak aktif");
        }

        if (user.getCustomer() == null) {
            throw new BusinessException(
                    "Akun ini tidak terhubung ke data pelanggan"
            );
        }

        return user.getCustomer();
    }

    private Long newestOpenPeriodId() {
        LocalDate today = LocalDate.now();
        return periods.findAll().stream()
                .filter(p -> p.getStatus() == PeriodStatus.OPEN)
                .filter(p -> !today.isBefore(p.getOpenDate()) && !today.isAfter(p.getCloseDate()))
                .map(PoPeriod::getId)
                .max(Long::compare)
                .orElseThrow(() -> new BusinessException(
                        "Belum ada periode pemesanan yang dibuka"
                ));
    }

    private void requireWithinDates(Long periodId) {
        PoPeriod p = periods.findById(periodId)
                .orElseThrow(() -> new NotFoundException("Periode PO tidak ditemukan"));
        LocalDate today = LocalDate.now();
        if (today.isBefore(p.getOpenDate()) || today.isAfter(p.getCloseDate())) {
            throw new BusinessException("Pemesanan periode ini sudah ditutup");
        }
    }
}