package com.batchbite.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RepaymentRequest(
        @NotBlank(message = "Kode wajib diisi") @Size(max = 40, message = "Kode tidak valid") String code,
        @NotBlank(message = "Nomor kontak wajib diisi") @Size(max = 255, message = "Nomor kontak tidak valid") String contact) {
}
