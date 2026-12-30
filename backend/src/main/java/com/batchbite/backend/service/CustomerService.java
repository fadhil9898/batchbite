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

    // Untuk pendaftaran publik (tanpa login): jangan membocorkan nama pemilik kontak
    @Transactional(readOnly = true)
    public void checkContactPublic(String contact) {
        String digits = digitsOf(contact);
        if (digits.length() < 9 || digits.length() > 15) {
            throw new BusinessException("Nomor kontak tidak valid");
        }
        boolean used = repo.findAll().stream()
                .anyMatch(c -> digitsOf(c.getContact()).equals(digits));
        if (used) {
            throw new BusinessException(
                    "Nomor kontak ini sudah terdaftar. Hubungi Cireng 94 Naga jika ini nomor Anda");
        }
    }

    // 0812-3456, +62 812 3456, dan 08123456 dianggap kontak yang sama
    private static String digitsOf(String contact) {
        return contact == null ? "" : contact.replaceAll("\\D", "").replaceFirst("^62", "0");
    }
}