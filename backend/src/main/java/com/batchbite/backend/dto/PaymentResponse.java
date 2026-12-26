// PaymentResponse.java
package com.batchbite.backend.dto;

import com.batchbite.backend.entity.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public record PaymentResponse(
        Long id, BigDecimal amount, PaymentMethod method, String note,
        LocalDateTime paidAt, boolean active, PaymentType type,
        LocalDateTime voidedAt, String voidReason) {

    // Jenis dihitung urut dari pembayaran pertama: yang membuat sisa jadi 0 = PELUNASAN
    public static List<PaymentResponse> listFrom(SalesOrder order) {
        BigDecimal running = BigDecimal.ZERO;
        List<PaymentResponse> result = new ArrayList<>();

        for (Payment p : order.getPayments()) {
            PaymentType type = null;
            if (p.isActive()) {
                running = running.add(p.getAmount());
                type = running.compareTo(order.getTotalAmount()) >= 0
                        ? PaymentType.PELUNASAN
                        : PaymentType.UANG_MUKA;
            }
            result.add(new PaymentResponse(p.getId(), p.getAmount(), p.getMethod(), p.getNote(),
                    p.getPaidAt(), p.isActive(), type, p.getVoidedAt(), p.getVoidReason()));
        }
        return result;
    }
}