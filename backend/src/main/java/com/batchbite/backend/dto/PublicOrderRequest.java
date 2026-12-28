package com.batchbite.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

// downPayment true = bayar uang muka 50%, false = bayar lunas
public record PublicOrderRequest(
        @NotNull(message = "Periode PO wajib dipilih") Long periodId,
        @NotBlank(message = "Nama wajib diisi") @Size(max = 200, message = "Nama maksimal 200 karakter") String name,
        @NotBlank(message = "Nomor kontak wajib diisi") @Size(max = 30, message = "Nomor kontak maksimal 30 karakter") String contact,
        @NotNull(message = "Jenis pembayaran wajib dipilih") Boolean downPayment,
        @NotEmpty(message = "Pilih minimal satu produk") List<@NotNull(message = "Item tidak boleh kosong") @Valid OrderItemRequest> items) {
}
