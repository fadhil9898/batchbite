package com.batchbite.backend.dto;

import com.batchbite.backend.entity.OrderStatus;
import com.batchbite.backend.entity.PaymentStatus;
import com.batchbite.backend.entity.SalesOrder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id, Long customerId, String customerName, Long periodId, String periodName,
        OrderStatus status, BigDecimal totalAmount, String note,
        LocalDateTime createdAt, LocalDateTime updatedAt, List<Item> items,
        BigDecimal paidAmount, BigDecimal remainingAmount, PaymentStatus paymentStatus,
        List<PaymentResponse> payments,
        List<PaymentProofResponse> proofs, String repaymentCode) {

    public record Item(Long productId, String productName, String unit,
                       int quantity, BigDecimal unitPrice, BigDecimal subtotal) {
    }

    public static OrderResponse from(SalesOrder o) {
        List<Item> items = o.getItems().stream()
                .map(i -> new Item(i.getProduct().getId(), i.getProduct().getName(),
                        i.getProduct().getUnit(), i.getQuantity(),
                        i.getUnitPrice(), i.getSubtotal()))
                .toList();

        return new OrderResponse(o.getId(),
                o.getCustomer().getId(), o.getCustomer().getName(),
                o.getPeriod().getId(), o.getPeriod().getName(),
                o.getStatus(), o.getTotalAmount(), o.getNote(),
                o.getCreatedAt(), o.getUpdatedAt(), items,
                o.getPaidAmount(), o.getRemainingAmount(), o.getPaymentStatus(),
                PaymentResponse.listFrom(o),
                o.getProofs().stream().map(PaymentProofResponse::from).toList(),
                o.getRepaymentCode());
    }
}