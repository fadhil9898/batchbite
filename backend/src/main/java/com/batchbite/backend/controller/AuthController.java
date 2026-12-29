package com.batchbite.backend.controller;

import com.batchbite.backend.dto.RegisterRequest;
import com.batchbite.backend.entity.User;
import com.batchbite.backend.repository.UserRepository;
import com.batchbite.backend.service.AccountService;
import com.batchbite.backend.service.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AccountService accountService;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AccountService accountService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.accountService = accountService;
    }

    public record LoginRequest(
            @NotBlank(message = "Email wajib diisi")
            @Size(min = 3, max = 50, message = "Email harus 3-50 karakter")
            String username,

            @NotBlank(message = "Password wajib diisi")
            @Size(min = 8, max = 72, message = "Password harus 8-72 karakter")
            String password
    ) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        String username = request.username().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByUsername(username).orElse(null);

        boolean passwordMatches = user != null &&
                passwordEncoder.matches(request.password(), user.getPassword());

        if (user == null || !user.isActive() || !passwordMatches) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Email atau password salah"));
        }
        return ResponseEntity.ok(tokenBody(user));
    }

    // pelanggan mendaftar sendiri, langsung masuk (mengembalikan token)
    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        User user = accountService.registerCustomer(request);
        return ResponseEntity.ok(tokenBody(user));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        User user = userRepository.findByUsername(authentication.getName()).orElse(null);
        if (user == null || !user.isActive()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("username", user.getUsername());
        body.put("role", user.getRole());
        body.put("name", displayName(user));
        return ResponseEntity.ok(body);
    }

    private Map<String, Object> tokenBody(User user) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", jwtService.generateToken(user.getUsername(), user.getRole()));
        body.put("username", user.getUsername());
        body.put("role", user.getRole());
        body.put("name", displayName(user));
        return body;
    }

    private String displayName(User user) {
        return user.getName() == null || user.getName().isBlank()
                ? user.getUsername()
                : user.getName();
    }
}