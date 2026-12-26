package com.batchbite.backend.service;

import com.batchbite.backend.dto.ProductionResponse;
import com.batchbite.backend.entity.*;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.PoPeriodRepository;
import com.batchbite.backend.repository.SalesOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ProductionService {

    private final SalesOrderRepository orders;
    private final PoPeriodRepository periods;

    public ProductionService(SalesOrderRepository orders, PoPeriodRepository periods) {
        this.orders = orders;
        this.periods = periods;
    }

    public ProductionResponse recap(Long periodId) {
        PoPeriod period = null;
        if (periodId != null) {
            period = periods.findById(periodId)
                    .orElseThrow(() -> new NotFoundException("Periode PO tidak ditemukan"));
        }

        // pesanan dibatalkan tidak ikut direkap
        List<SalesOrder> active = orders.findAll().stream()
                .filter(o -> periodId == null || o.getPeriod().getId().equals(periodId))
                .filter(o -> o.getStatus() != OrderStatus.DIBATALKAN)
                .toList();

        Map<Long, Totals> byProduct = new LinkedHashMap<>();
        for (SalesOrder order : active) {
            for (OrderItem item : order.getItems()) {
                Totals t = byProduct.computeIfAbsent(
                        item.getProduct().getId(), id -> new Totals(item.getProduct()));
                t.add(order.getStatus(), item.getQuantity());
            }
        }

        List<ProductionResponse.Item> items = byProduct.values().stream()
                .sorted(Comparator.comparing((Totals t) -> t.product.getName(),
                        String.CASE_INSENSITIVE_ORDER))
                .map(t -> new ProductionResponse.Item(
                        t.product.getId(), t.product.getName(), t.product.getUnit(),
                        t.waiting + t.inProduction + t.done,
                        t.waiting, t.inProduction, t.done))
                .toList();

        return new ProductionResponse(
                period == null ? null : period.getId(),
                period == null ? null : period.getName(),
                active.size(),
                items);
    }

    private static class Totals {
        final Product product;
        long waiting;
        long inProduction;
        long done;

        Totals(Product product) {
            this.product = product;
        }

        void add(OrderStatus status, int quantity) {
            if (status == OrderStatus.BARU) {
                waiting += quantity;
            } else if (status == OrderStatus.DIPRODUKSI) {
                inProduction += quantity;
            } else if (status == OrderStatus.SELESAI) {
                done += quantity;
            }
        }
    }
}