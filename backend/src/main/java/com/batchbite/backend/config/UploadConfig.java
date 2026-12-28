package com.batchbite.backend.config;

import com.batchbite.backend.entity.PaymentProofPhoto;
import jakarta.servlet.MultipartConfigElement;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class UploadConfig {

    // Diatur di sini, bukan di application.properties, supaya file konfigurasi yang sudah ada tidak perlu diubah
    @Bean
    MultipartConfigElement multipartConfigElement() {
        return new MultipartConfigElement("",
                PaymentProofPhoto.MAX_BYTES,
                PaymentProofPhoto.MAX_BYTES + 100_000L,
                PaymentProofPhoto.MAX_BYTES + 100_000);
    }
}
