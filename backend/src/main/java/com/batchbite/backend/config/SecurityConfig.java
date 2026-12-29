package com.batchbite.backend.config;

import com.batchbite.backend.service.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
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
@EnableWebSecurity
public class SecurityConfig {

    private final JwtService jwtService;

    public SecurityConfig(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) ->
                                response.sendError(
                                        HttpServletResponse.SC_UNAUTHORIZED,
                                        "Unauthorized"
                                )
                        )
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                response.sendError(
                                        HttpServletResponse.SC_FORBIDDEN,
                                        "Forbidden"
                                )
                        )
                )
                .authorizeHttpRequests(a -> a
                        // Terbuka untuk siapa saja
                        .requestMatchers(
                                "/api/ping",
                                "/api/auth/login",
                                "/api/auth/register"
                        ).permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/api/public/**").permitAll()

                        // Semua peran yang sudah login
                        .requestMatchers("/api/auth/me").authenticated()

                        // Jalur khusus pelanggan
                        .requestMatchers("/api/me/**").hasRole("PELANGGAN")

                        // Endpoint khusus ADMIN dan STAFF
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/staff/**").hasAnyRole("ADMIN", "STAFF")

                        // Master data: hanya ADMIN yang boleh menambah
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/products",
                                "/api/ingredients",
                                "/api/customers",
                                "/api/po-periods"
                        ).hasRole("ADMIN")

                        // Master data: hanya ADMIN yang boleh mengubah
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/products/*",
                                "/api/ingredients/*",
                                "/api/customers/*",
                                "/api/po-periods/*"
                        ).hasRole("ADMIN")

                        // Pembatalan pembayaran: hanya ADMIN
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/orders/*/payments/*/cancel"
                        ).hasRole("ADMIN")

                        // Review bukti pembayaran melalui endpoint lama: hanya ADMIN
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/orders/*/payment-proofs/*/accept",
                                "/api/orders/*/payment-proofs/*/reject"
                        ).hasRole("ADMIN")

                        // Endpoint lainnya: ADMIN dan STAFF
                        .requestMatchers("/api/**").hasAnyRole("ADMIN", "STAFF")

                        // Selain itu ditolak
                        .anyRequest().denyAll()
                )
                .addFilterBefore(
                        new JwtAuthFilter(jwtService),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        config.setAllowedOrigins(List.of("http://localhost:5173"));
        config.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource src = new UrlBasedCorsConfigurationSource();
        src.registerCorsConfiguration("/**", config);

        return src;
    }
}