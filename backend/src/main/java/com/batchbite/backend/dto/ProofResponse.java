package com.batchbite.backend.dto;

import com.batchbite.backend.entity.PaymentProof;
import com.batchbite.backend.entity.ProofStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProofResponse(
        Long id, Long orderId, String customerName, BigDecimal amount,
        ProofStatus status, String note, String rejectReason,
        LocalDateTime createdAt, LocalDateTime reviewedAt, String reviewedBy) {

    public static ProofResponse from(PaymentProof p) {
        return new ProofResponse(
                p.getId(),
                p.getOrder().getId(),
                p.getOrder().getCustomer().getName(),
                p.getAmount(),
                p.getStatus(),
                p.getNote(),
                p.getRejectReason(),
                p.getCreatedAt(),
                p.getReviewedAt(),
                p.getReviewedBy());
    }
}