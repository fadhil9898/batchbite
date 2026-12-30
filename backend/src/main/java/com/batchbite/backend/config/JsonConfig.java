package com.batchbite.backend.config;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.DeserializationFeature;

@Configuration
public class JsonConfig {

    // Jumlah pecahan (misalnya 2.5) ditolak dengan 400, tidak dibulatkan diam-diam menjadi 2
    @Bean
    JsonMapperBuilderCustomizer rejectFractionalIntegers() {
        return builder -> builder.disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT);
    }
}
