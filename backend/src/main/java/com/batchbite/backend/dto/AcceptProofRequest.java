package com.batchbite.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record AcceptProofRequest(
        @NotNull(message = "Nominal wajib diisi")
        @DecimalMin(value = "0.01", message = "Nominal harus lebih dari 0")
        @Digits(integer = 12, fraction = 2, message = "Nominal maksimal 2 angka di belakang koma")
        BigDecimal amount) {
}
