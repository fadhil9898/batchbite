package com.batchbite.backend.service;

import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerService {

    private final CustomerRepository repo;

    public CustomerService(CustomerRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public void checkContact(String contact, Long ownId) {
        String digits = digitsOf(contact);
        if (digits.length() < 9) {
            throw new BusinessException("Nomor kontak tidak valid");
        }
        repo.findAll().stream()
                .filter(c -> !c.getId().equals(ownId))
                .filter(c -> digitsOf(c.getContact()).equals(digits))
                .findFirst()
                .ifPresent(c -> {
                    throw new BusinessException("Kontak sudah dipakai " + c.getName());
                });
    }

    // 0812-3456, +62 812 3456, dan 08123456 dianggap kontak yang sama
    private static String digitsOf(String contact) {
        return contact == null ? "" : contact.replaceAll("\\D", "").replaceFirst("^62", "0");
    }
}