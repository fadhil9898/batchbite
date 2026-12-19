package com.batchbite.backend.config;


import com.batchbite.backend.entity.User;
import com.batchbite.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin-password}")
    private String adminPassword;

    @Value("${app.seed.staff-password}")
    private String staffPassword;

    public DataInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            User admin = new User();

            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            admin.setActive(true);

            userRepository.save(admin);

            System.out.println("Admin berhasil dibuat!");
        }
        if (userRepository.findByUsername("staff").isEmpty()) {
            User staff = new User();

            staff.setUsername("staff");
            staff.setPassword(passwordEncoder.encode(staffPassword));
            staff.setRole("STAFF");
            staff.setActive(true);

            userRepository.save(staff);
            System.out.println("Staff berhasil dibuat");
        }
    }

}
