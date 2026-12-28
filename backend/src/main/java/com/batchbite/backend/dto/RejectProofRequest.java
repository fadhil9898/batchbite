package com.batchbite.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// cancelOrder true = pesanan ikut dibatalkan. Selain itu dibuatkan kode bayar ulang.
public record RejectProofRequest(
        @NotBlank(message = "Alasan penolakan wajib diisi")
        @Size(max = 255, message = "Alasan maksimal 255 karakter")
        String reason,
        Boolean cancelOrder) {
}
