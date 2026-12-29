package com.batchbite.backend.config;

import com.batchbite.backend.entity.Customer;
import com.batchbite.backend.entity.User;
import com.batchbite.backend.repository.CustomerRepository;
import com.batchbite.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final String ADMIN_EMAIL = "admin@batchbite.id";
    private static final String STAFF_EMAIL = "staf@batchbite.id";
    private static final String CUSTOMER_EMAIL = "pelanggan@batchbite.id";

    private final UserRepository users;
    private final CustomerRepository customers;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin-password}")
    private String adminPassword;

    @Value("${app.seed.staff-password}")
    private String staffPassword;

    @Value("${app.seed.customer-password:}")
    private String customerPassword;

    public DataInitializer(UserRepository users, CustomerRepository customers,
                           PasswordEncoder passwordEncoder) {
        this.users = users;
        this.customers = customers;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seed(ADMIN_EMAIL, "Admin 94 Naga", "ADMIN", adminPassword, null);
        seed(STAFF_EMAIL, "Staf 94 Naga", "STAFF", staffPassword, null);

        if (!users.existsByUsername(CUSTOMER_EMAIL) && customerPassword != null
                && !customerPassword.isBlank()) {
            Customer customer = new Customer();
            customer.setName("Pelanggan Demo (contoh)");
            customer.setContact("081200000001");
            customer = customers.save(customer);
            seed(CUSTOMER_EMAIL, customer.getName(), "PELANGGAN", customerPassword, customer);
        }
    }

    private void seed(String email, String name, String role, String rawPassword, Customer customer) {
        if (users.existsByUsername(email)) {
            return;
        }
        if (rawPassword == null || rawPassword.length() < 8) {
            System.out.println("Akun " + email + " dilewati: password seed kosong atau kurang dari 8 karakter");
            return;
        }
        User user = new User();
        user.setUsername(email);
        user.setName(name);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setActive(true);
        user.setCustomer(customer);
        users.save(user);
        System.out.println("Akun dibuat: " + email + " (" + role + ")");
    }
}