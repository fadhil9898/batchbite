package com.batchbite.backend.controller;

import com.batchbite.backend.dto.ProofResponse;
import com.batchbite.backend.dto.RejectProofRequest;
import com.batchbite.backend.entity.ProofStatus;
import com.batchbite.backend.service.ProofService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/proofs")
public class ProofController {

    private final ProofService service;

    public ProofController(ProofService service) {
        this.service = service;
    }

    @GetMapping
    public List<ProofResponse> list(@RequestParam(required = false) ProofStatus status) {
        return service.list(status);
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> image(@PathVariable Long id) {
        ProofService.ImageData img = service.image(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.type()))
                .header("Cache-Control", "private, max-age=300")
                .body(img.bytes());
    }

    @PutMapping("/{id}/accept")
    public ProofResponse accept(Authentication auth, @PathVariable Long id) {
        return service.accept(id, auth.getName());
    }

    @PutMapping("/{id}/reject")
    public ProofResponse reject(Authentication auth, @PathVariable Long id,
                                @Valid @RequestBody RejectProofRequest in) {
        return service.reject(id, in.reason(), auth.getName());
    }
}
