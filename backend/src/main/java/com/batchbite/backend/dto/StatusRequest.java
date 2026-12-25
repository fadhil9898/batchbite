package com.batchbite.backend.dto;

import com.batchbite.backend.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record StatusRequest(
        @NotNull(message = "Status wajib diisi") OrderStatus status) {
}
