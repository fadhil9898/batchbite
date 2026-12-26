package com.batchbite.backend.dto;

import com.batchbite.backend.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull(message = "Nominal wajib diisi")
        @DecimalMin(value = "0.01", message = "Nominal harus lebih dari 0")
        @Digits(integer = 12, fraction = 2, message = "Nominal maksimal 2 angka di belakang koma")
        BigDecimal amount,

        @NotNull(message = "Metode pembayaran wajib dipilih")
        PaymentMethod method,

        @Size(max = 255, message = "Catatan maksimal 255 karakter")
        String note) {
}
