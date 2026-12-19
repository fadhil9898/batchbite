package com.batchbite.backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthorizationTestController {

    @GetMapping("/admin/test")
    public Map<String, String> adminTest() {
        return Map.of(
                "message", "Akses ADMIN berhasil"
        );
    }

    @GetMapping("/staff/test")
    public Map<String, String> staffTest() {
        return Map.of(
                "message", "Akses STAFF berhasil"
        );
    }
}