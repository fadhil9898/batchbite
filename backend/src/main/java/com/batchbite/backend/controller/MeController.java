package com.batchbite.backend.controller;

import com.batchbite.backend.dto.MyOrderRequest;
import com.batchbite.backend.dto.MyOrderResponse;
import com.batchbite.backend.dto.ProofResponse;
import com.batchbite.backend.service.PortalService;
import com.batchbite.backend.service.ProofService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/me")
public class MeController {

    private final PortalService portal;

    public MeController(PortalService portal) {
        this.portal = portal;
    }

    @GetMapping("/orders")
    public List<MyOrderResponse> orders(Authentication auth) {
        return portal.myOrders(auth.getName());
    }

    @PostMapping("/orders")
    public MyOrderResponse create(Authentication auth, @Valid @RequestBody MyOrderRequest in) {
        return portal.createOrder(auth.getName(), in);
    }

    @PutMapping("/orders/{id}/cancel")
    public MyOrderResponse cancel(Authentication auth, @PathVariable Long id) {
        return portal.cancel(auth.getName(), id);
    }

    @PostMapping(value = "/orders/{id}/proofs", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProofResponse submitProof(Authentication auth,
                                     @PathVariable Long id,
                                     @RequestParam(required = false) BigDecimal amount,
                                     @RequestParam(required = false) String note,
                                     @RequestParam(name = "image", required = false) MultipartFile image) {
        return portal.submitProof(auth.getName(), id, amount, note, image);
    }

    @GetMapping("/proofs/{id}/image")
    public ResponseEntity<byte[]> proofImage(Authentication auth, @PathVariable Long id) {
        ProofService.ImageData img = portal.myProofImage(auth.getName(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.type()))
                .header("Cache-Control", "private, max-age=300")
                .body(img.bytes());
    }
}
