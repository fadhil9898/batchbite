package com.batchbite.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record StockAdjustmentRequest(
        @NotNull(message = "Saldo hitungan wajib diisi")
        @DecimalMin(value = "0", message = "Saldo hitungan tidak boleh negatif")
        @Digits(integer = 10, fraction = 2, message = "Saldo maksimal 2 angka di belakang koma")
        BigDecimal countedBalance,

        @NotBlank(message = "Alasan penyesuaian wajib diisi")
        @Size(max = 255, message = "Alasan maksimal 255 karakter")
        String reason) {
}