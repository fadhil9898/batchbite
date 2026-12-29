package com.batchbite.backend.dto;

import java.time.LocalDate;

public record PublicPeriodResponse(Long id, String name, LocalDate openDate, LocalDate closeDate) {
}
