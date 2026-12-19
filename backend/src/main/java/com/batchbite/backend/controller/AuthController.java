package com.batchbite.backend.controller;

import com.batchbite.backend.entity.User;
import com.batchbite.backend.service.JwtService;
import com.batchbite.backend.repository.UserRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public record LoginRequest(
            @NotBlank(message = "Username wajib diisi")
            @Size(min = 3, max = 50, message = "Username harus 3-50 karakter")
            String username,

            @NotBlank(message = "Password wajib diisi")
            @Size(min = 8, max = 72, message = "Password harus 8-72 karakter")
            String password
    ) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request
    ) {
        User user = userRepository.findByUsername(request.username()).orElse(null);

        boolean passwordMatches = user != null &&
                passwordEncoder.matches(request.password(), user.getPassword());

        if (user == null || !user.isActive() || !passwordMatches) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Username atau password salah"));
        }

        String token = jwtService.generateToken(
                user.getUsername(),
                user.getRole()
        );

        return ResponseEntity.ok(Map.of(
                "token", token,
                "username", user.getUsername(),
                "role", user.getRole()
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(
            org.springframework.security.core.Authentication authentication
    ) {
        return ResponseEntity.ok(Map.of(
                "username", authentication.getName()
        ));
    }
}
