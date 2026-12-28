package com.batchbite.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// period null = belum ada periode yang bisa ditampilkan. products hanya diisi saat open true.
public record OrderFormResponse(boolean open, Period period, List<Item> products) {

    public record Period(Long id, String name, LocalDate openDate, LocalDate closeDate) {
    }

    public record Item(Long id, String name, BigDecimal price, String unit) {
    }
}
