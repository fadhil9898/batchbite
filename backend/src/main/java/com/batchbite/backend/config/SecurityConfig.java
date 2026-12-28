package com.batchbite.backend.config;

import com.batchbite.backend.service.JwtService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain chain(HttpSecurity http, JwtService jwtService) throws Exception {
        http.csrf(c -> c.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(s ->
                        s.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpStatus.UNAUTHORIZED.value());
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpStatus.FORBIDDEN.value());
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write(
                                    "{\"message\":\"Anda tidak punya izin untuk aksi ini\"}");
                        })
                )
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/ping", "/api/auth/login").permitAll()
                        .requestMatchers("/error").permitAll()

                        // halaman pelanggan, tanpa login
                        .requestMatchers("/api/public/**").permitAll()

                        // endpoint khusus pengujian peran
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/staff/**").hasAnyRole("ADMIN", "STAFF")

                        // master data: hanya ADMIN yang boleh menambah dan mengubah
                        .requestMatchers(HttpMethod.POST,
                                "/api/products", "/api/ingredients",
                                "/api/customers", "/api/po-periods").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/products/*", "/api/ingredients/*",
                                "/api/customers/*", "/api/po-periods/*").hasRole("ADMIN")

                        // pembatalan pembayaran: hanya ADMIN
                        .requestMatchers(HttpMethod.PUT,
                                "/api/orders/*/payments/*/cancel").hasRole("ADMIN")

                        // terima atau tolak bukti bayar: hanya ADMIN
                        .requestMatchers(HttpMethod.PUT,
                                "/api/orders/*/payment-proofs/*/accept",
                                "/api/orders/*/payment-proofs/*/reject").hasRole("ADMIN")

                        // Pilihan B (penyesuaian stok khusus ADMIN): hapus tanda // di dua baris ini
                        // .requestMatchers(HttpMethod.POST,
                        //         "/api/ingredients/*/stock-adjustments").hasRole("ADMIN")

                        // sisanya (semua GET, pesanan, pembayaran, mutasi dan penyesuaian stok): semua yang login
                        .anyRequest().authenticated()
                )
                .addFilterBefore(
                        new JwtAuthFilter(jwtService),
                        UsernamePasswordAuthenticationFilter.class
                );
        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cfg = new CorsConfiguration();

        cfg.setAllowedOrigins(List.of("http://localhost:5173"));
        cfg.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );
        cfg.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource src =
                new UrlBasedCorsConfigurationSource();

        src.registerCorsConfiguration("/**", cfg);

        return src;
    }
}