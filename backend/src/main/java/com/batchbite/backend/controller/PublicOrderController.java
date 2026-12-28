package com.batchbite.backend.controller;

import com.batchbite.backend.dto.*;
import com.batchbite.backend.service.PublicOrderService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

// Halaman pelanggan, tanpa login
@RestController
@RequestMapping("/api/public")
public class PublicOrderController {

    private final PublicOrderService service;

    public PublicOrderController(PublicOrderService service) {
        this.service = service;
    }

    @GetMapping("/order-form")
    public OrderFormResponse form() {
        return service.form();
    }

    @PostMapping(value = "/orders", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PublicOrderResponse order(@Valid @RequestPart("data") PublicOrderRequest in,
                                     @RequestPart("photo") MultipartFile photo) throws IOException {
        return service.order(in, photo.getBytes());
    }

    @PostMapping("/repayments/lookup")
    public RepaymentResponse lookup(@Valid @RequestBody RepaymentRequest in) {
        return service.lookup(in);
    }

    @PostMapping(value = "/repayments/proof", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public void repay(@Valid @RequestPart("data") RepaymentRequest in,
                      @RequestPart("photo") MultipartFile photo) throws IOException {
        service.repay(in, photo.getBytes());
    }
}
