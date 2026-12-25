package com.batchbite.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderRequest(
        @NotNull(message = "Pelanggan wajib dipilih") Long customerId,
        @NotNull(message = "Periode PO wajib dipilih") Long periodId,
        @Size(max = 255, message = "Catatan maksimal 255 karakter") String note,
        @NotEmpty(message = "Pesanan minimal berisi 1 produk") List<@NotNull(message = "Item tidak boleh kosong") @Valid OrderItemRequest> items) {
}
