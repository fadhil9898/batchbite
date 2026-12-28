package com.batchbite.backend.dto;

import com.batchbite.backend.entity.PaymentProof;
import com.batchbite.backend.entity.ProofStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentProofResponse(
        Long id, BigDecimal amount, ProofStatus status, String rejectReason,
        LocalDateTime createdAt, LocalDateTime reviewedAt, String reviewedBy) {

    public static PaymentProofResponse from(PaymentProof p) {
        return new PaymentProofResponse(p.getId(), p.getAmount(), p.getStatus(), p.getRejectReason(),
                p.getCreatedAt(), p.getReviewedAt(), p.getReviewedBy());
    }
}
