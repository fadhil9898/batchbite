package com.batchbite.backend.service;

import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.entity.OrderStatus;
import com.batchbite.backend.entity.PaymentMethod;
import com.batchbite.backend.entity.PaymentProof;
import com.batchbite.backend.entity.PaymentProofPhoto;
import com.batchbite.backend.entity.SalesOrder;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.PaymentProofPhotoRepository;
import com.batchbite.backend.repository.PaymentProofRepository;
import com.batchbite.backend.repository.SalesOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Optional;

@Service
@Transactional
public class PaymentProofService {

    // Tanpa huruf dan angka yang mirip (I, L, O, 0, 1) supaya mudah diketik ulang
    private static final String CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;

    private final SecureRandom random = new SecureRandom();
    private final SalesOrderRepository orders;
    private final PaymentProofRepository proofs;
    private final PaymentProofPhotoRepository photos;
    private final PaymentService payments;
    private final FileStorageService files;

    public PaymentProofService(SalesOrderRepository orders, PaymentProofRepository proofs,
                               PaymentProofPhotoRepository photos, PaymentService payments,
                               FileStorageService files) {
        this.orders = orders;
        this.proofs = proofs;
        this.photos = photos;
        this.payments = payments;
        this.files = files;
    }

    // Pesanan harus sudah dikunci atau baru dibuat oleh pemanggil
    void submit(SalesOrder order, BigDecimal amount, byte[] photo) {
        String contentType = imageType(photo);
        PaymentProof proof = proofs.save(new PaymentProof(order, amount));
        photos.save(new PaymentProofPhoto(proof.getId(), contentType, photo));
        order.getProofs().add(proof);
    }

    @Transactional(readOnly = true)
    public PaymentProofPhoto photo(Long orderId, Long proofId) {
        return proofs.findById(proofId)
                .filter(p -> p.getOrder().getId().equals(orderId))
                .flatMap(p -> p.getImageFile() == null
                        ? photos.findById(p.getId())
                        // bukti dari akun pelanggan menyimpan fotonya di folder uploads
                        : Optional.of(new PaymentProofPhoto(
                        p.getId(), p.getImageType(), files.load(p.getImageFile()))))
                .orElseThrow(() -> new NotFoundException("Bukti bayar tidak ditemukan"));
    }

    // Nominal diisi Admin sesuai uang yang benar-benar masuk, jadi bisa berbeda dari yang diminta
    public OrderResponse accept(Long orderId, Long proofId, BigDecimal amount, String username) {
        SalesOrder order = lockedOrder(orderId);
        PaymentProof proof = pendingProof(order, proofId);

        payments.record(order, amount, PaymentMethod.QRIS, "Bukti dari pelanggan", proof.getCreatedAt());
        proof.accept(username);
        order.setRepaymentCode(null);
        return OrderResponse.from(order);
    }

    public OrderResponse reject(Long orderId, Long proofId, String reason, boolean cancelOrder, String username) {
        SalesOrder order = lockedOrder(orderId);
        PaymentProof proof = pendingProof(order, proofId);

        if (cancelOrder) {
            if (order.getPaidAmount().signum() > 0) {
                throw new BusinessException("Pesanan sudah ada pembayaran, jadi tidak bisa dibatalkan dari sini");
            }
            if (order.getStatus() == OrderStatus.SELESAI) {
                throw new BusinessException("Pesanan yang sudah selesai tidak bisa dibatalkan");
            }
            order.setStatus(OrderStatus.DIBATALKAN);
            order.setUpdatedAt(LocalDateTime.now());
            order.setRepaymentCode(null);
        } else {
            giveCode(order);
        }
        proof.reject(username, reason.trim());
        return OrderResponse.from(order);
    }

    public OrderResponse requestRepayment(Long orderId) {
        SalesOrder order = lockedOrder(orderId);
        if (order.getStatus() == OrderStatus.DIBATALKAN) {
            throw new BusinessException("Pesanan sudah dibatalkan");
        }
        if (order.getRemainingAmount().signum() <= 0) {
            throw new BusinessException("Pesanan sudah lunas");
        }
        if (order.hasPendingProof()) {
            throw new BusinessException("Ada bukti bayar yang menunggu diperiksa. Terima atau tolak bukti itu dulu");
        }
        giveCode(order);
        return OrderResponse.from(order);
    }

    private void giveCode(SalesOrder order) {
        if (order.getRepaymentCode() != null) {
            return;
        }
        StringBuilder code = new StringBuilder("BU-%04d-".formatted(order.getId()));
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        }
        order.setRepaymentCode(code.toString());
    }

    private SalesOrder lockedOrder(Long id) {
        return orders.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Pesanan tidak ditemukan"));
    }

    private PaymentProof pendingProof(SalesOrder order, Long proofId) {
        PaymentProof proof = order.getProofs().stream()
                .filter(p -> p.getId().equals(proofId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Bukti bayar tidak ditemukan"));
        if (!proof.isPending()) {
            throw new BusinessException("Bukti bayar ini sudah diperiksa");
        }
        return proof;
    }

    // Jenis file dibaca dari isinya, karena nama dan Content-Type dari pengirim bisa dipalsukan
    private static String imageType(byte[] b) {
        if (startsWith(b, 0, new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})) {
            return "image/jpeg";
        }
        if (startsWith(b, 0, new byte[]{(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'})) {
            return "image/png";
        }
        if (startsWith(b, 0, "RIFF".getBytes(StandardCharsets.US_ASCII))
                && startsWith(b, 8, "WEBP".getBytes(StandardCharsets.US_ASCII))) {
            return "image/webp";
        }
        throw new BusinessException("Foto bukti bayar harus berupa JPG, PNG, atau WebP");
    }

    private static boolean startsWith(byte[] data, int from, byte[] prefix) {
        return data.length >= from + prefix.length
                && Arrays.equals(data, from, from + prefix.length, prefix, 0, prefix.length);
    }
}