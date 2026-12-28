package com.batchbite.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record RepaymentResponse(
        Long orderId, String customerName, List<Item> items,
        BigDecimal totalAmount, BigDecimal remainingAmount, String rejectReason) {

    public record Item(String productName, int quantity) {
    }
}
