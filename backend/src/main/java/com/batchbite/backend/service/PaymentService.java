package com.batchbite.backend.service;

import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.dto.PaymentRequest;
import com.batchbite.backend.entity.OrderStatus;
import com.batchbite.backend.entity.Payment;
import com.batchbite.backend.entity.SalesOrder;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.PaymentRepository;
import com.batchbite.backend.repository.SalesOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@Transactional
public class PaymentService {

    private final SalesOrderRepository orders;
    private final PaymentRepository payments;

    public PaymentService(SalesOrderRepository orders, PaymentRepository payments) {
        this.orders = orders;
        this.payments = payments;
    }

    public OrderResponse add(Long orderId, PaymentRequest in) {
        SalesOrder order = lockedOrder(orderId);

        if (order.getStatus() == OrderStatus.DIBATALKAN) {
            throw new BusinessException("Pesanan yang dibatalkan tidak bisa menerima pembayaran");
        }

        BigDecimal remaining = order.getRemainingAmount();
        if (remaining.signum() <= 0) {
            throw new BusinessException("Pesanan sudah lunas");
        }
        if (in.amount().compareTo(remaining) > 0) {
            throw new BusinessException("Nominal melebihi sisa tagihan (Rp" + plain(remaining) + ")");
        }

        Payment payment = payments.save(new Payment(order, in.amount(), in.method(), in.note()));
        order.getPayments().add(payment);
        return OrderResponse.from(order);
    }

    public OrderResponse cancel(Long orderId, Long paymentId, String reason) {
        SalesOrder order = lockedOrder(orderId);

        Payment payment = order.getPayments().stream()
                .filter(p -> p.getId().equals(paymentId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Pembayaran tidak ditemukan"));

        if (!payment.isActive()) {
            throw new BusinessException("Pembayaran sudah dibatalkan");
        }

        payment.cancel(reason.trim());
        return OrderResponse.from(order);
    }

    private SalesOrder lockedOrder(Long id) {
        return orders.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Pesanan tidak ditemukan"));
    }

    private String plain(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }
}