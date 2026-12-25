package com.batchbite.backend.dto;

import com.batchbite.backend.entity.PeriodStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record PeriodRequest(
        @NotBlank(message = "Nama Periode wajib diisi") @Size(max = 255, message = "Nama periode maksimal 255 karakter") String name,
        @NotNull(message = "Tanggal buka wajib diisi") LocalDate openDate,
        @NotNull(message = "Tanggal tutup wajib diisi") LocalDate closeDate,
        PeriodStatus status) {

}
