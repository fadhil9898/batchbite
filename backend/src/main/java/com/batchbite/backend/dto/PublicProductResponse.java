package com.batchbite.backend.dto;

import java.math.BigDecimal;

public record PublicProductResponse(Long id, String name, BigDecimal price, String unit) {
}