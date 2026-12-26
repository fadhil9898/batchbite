package com.batchbite.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelPaymentRequest(
        @NotBlank(message = "Alasan pembatalan wajib diisi")
        @Size(max = 255, message = "Alasan maksimal 255 karakter")
        String reason) {
}
