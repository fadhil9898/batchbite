package com.batchbite.backend.dto;

import com.batchbite.backend.entity.StockMovementType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record StockMovementRequest(
        @NotNull(message = "Jenis mutasi wajib dipilih")
        StockMovementType type,
        @NotNull(message = "Jumlah wajib diisi")
        @DecimalMin(value = "0.01", message = "Jumlah harus lebih dari 0")
        @Digits(integer = 10, fraction = 2, message = "Jumlah maksimal 2 angka di belakang koma")
        BigDecimal quantity,

        @Size(max = 255, message = "Catatan maksimal 255 karakter")
        String note) {
}
