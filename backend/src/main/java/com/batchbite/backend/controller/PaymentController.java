package com.batchbite.backend.controller;


import com.batchbite.backend.dto.CancelPaymentRequest;
import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.dto.PaymentRequest;
import com.batchbite.backend.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders/{orderId}/payments")
public class PaymentController {
    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    @PostMapping
    public OrderResponse add(@PathVariable Long orderId,
                             @Valid @RequestBody PaymentRequest in) {
        return service.add(orderId, in);
    }

    //pembayaran dibatalkan tapi tetap tercatat
    @PutMapping("/{paymentId}/cancel")
    public OrderResponse cancel(@PathVariable Long orderId,
                                @PathVariable Long paymentId,
                                @Valid @RequestBody CancelPaymentRequest in) {
        return service.cancel(orderId, paymentId, in.reason());
    }
}
