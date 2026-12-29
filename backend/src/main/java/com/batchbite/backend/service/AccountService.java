package com.batchbite.backend.service;

import com.batchbite.backend.dto.RegisterRequest;
import com.batchbite.backend.entity.Customer;
import com.batchbite.backend.entity.User;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.repository.CustomerRepository;
import com.batchbite.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AccountService {

    private final UserRepository users;
    private final CustomerRepository customers;
    private final CustomerService customerService;
    private final PasswordEncoder encoder;

    public AccountService(UserRepository users, CustomerRepository customers,
                          CustomerService customerService, PasswordEncoder encoder) {
        this.users = users;
        this.customers = customers;
        this.customerService = customerService;
        this.encoder = encoder;
    }

    @Transactional
    public User registerCustomer(RegisterRequest in) {
        String email = in.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByUsername(email)) {
            throw new BusinessException("Email sudah terdaftar");
        }

        // kontak yang sudah dipakai pelanggan lain ditolak, tidak digabung otomatis,
        // supaya orang lain tidak bisa melihat pesanan milik nomor itu
        String contact = in.contact().trim();
        customerService.checkContact(contact, null);

        Customer customer = new Customer();
        customer.setName(in.name().trim());
        customer.setContact(contact);
        customer = customers.save(customer);

        User user = new User();
        user.setUsername(email);
        user.setName(customer.getName());
        user.setPassword(encoder.encode(in.password()));
        user.setRole("PELANGGAN");
        user.setCustomer(customer);
        return users.save(user);
    }
}