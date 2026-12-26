package com.batchbite.backend.dto;

import java.util.List;

public record ProductionResponse(
        Long periodId, String periodName, int orderCount, List<Item> items) {

    public record Item(
            Long productId, String productName, String unit,
            long totalQuantity, long waitingQuantity,
            long inProductionQuantity, long doneQuantity) {
    }
}