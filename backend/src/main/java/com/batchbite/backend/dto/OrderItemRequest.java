package com.batchbite.backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record OrderItemRequest(
        @NotNull(message = "Produk wajib dipilih") Long productId,
        @NotNull(message = "Jumlah wajib diisi") @Min(value = 1, message = "Jumlah minimal 1") @Max(value = 100000, message = "Jumlah maksimal 100000") Integer quantity) {
}
