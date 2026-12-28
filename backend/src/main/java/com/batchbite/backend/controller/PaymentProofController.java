package com.batchbite.backend.controller;

import com.batchbite.backend.dto.AcceptProofRequest;
import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.dto.RejectProofRequest;
import com.batchbite.backend.entity.PaymentProofPhoto;
import com.batchbite.backend.service.PaymentProofService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders/{orderId}")
public class PaymentProofController {

    private final PaymentProofService service;

    public PaymentProofController(PaymentProofService service) {
        this.service = service;
    }

    @GetMapping("/payment-proofs/{proofId}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable Long orderId, @PathVariable Long proofId) {
        PaymentProofPhoto photo = service.photo(orderId, proofId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.getContentType()))
                .body(photo.getContent());
    }

    @PutMapping("/payment-proofs/{proofId}/accept")
    public OrderResponse accept(@PathVariable Long orderId, @PathVariable Long proofId,
                                @Valid @RequestBody AcceptProofRequest in, Authentication user) {
        return service.accept(orderId, proofId, in.amount(), user.getName());
    }

    @PutMapping("/payment-proofs/{proofId}/reject")
    public OrderResponse reject(@PathVariable Long orderId, @PathVariable Long proofId,
                                @Valid @RequestBody RejectProofRequest in, Authentication user) {
        return service.reject(orderId, proofId, in.reason(), Boolean.TRUE.equals(in.cancelOrder()), user.getName());
    }

    @PostMapping("/repayment-code")
    public OrderResponse requestRepayment(@PathVariable Long orderId) {
        return service.requestRepayment(orderId);
    }
}
