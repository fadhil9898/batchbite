package com.batchbite.backend.dto;

import java.math.BigDecimal;

public record PublicOrderResponse(Long orderId, BigDecimal totalAmount, BigDecimal proofAmount) {
}
