package com.batchbite.backend.service;

import com.batchbite.backend.dto.PaymentRequest;
import com.batchbite.backend.dto.ProofResponse;
import com.batchbite.backend.entity.PaymentMethod;
import com.batchbite.backend.entity.PaymentProof;
import com.batchbite.backend.entity.OrderStatus;
import com.batchbite.backend.entity.ProofStatus;
import com.batchbite.backend.entity.SalesOrder;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.PaymentProofPhotoRepository;
import com.batchbite.backend.repository.PaymentProofRepository;
import com.batchbite.backend.repository.SalesOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class ProofService {

    public record ImageData(byte[] bytes, String type) {
    }

    private final PaymentProofRepository proofs;
    private final SalesOrderRepository orders;
    private final PaymentProofPhotoRepository photos;
    private final FileStorageService files;
    private final PaymentService paymentService;

    public ProofService(PaymentProofRepository proofs, SalesOrderRepository orders,
                        PaymentProofPhotoRepository photos, FileStorageService files, PaymentService paymentService) {
        this.proofs = proofs;
        this.orders = orders;
        this.photos = photos;
        this.files = files;
        this.paymentService = paymentService;
    }

    // dipanggil setelah kepemilikan pesanan diperiksa oleh PortalService
    public ProofResponse submit(Long orderId, BigDecimal amount, String note, MultipartFile image) {
        SalesOrder order = orders.findByIdForUpdate(orderId)
                .orElseThrow(() -> new NotFoundException("Pesanan tidak ditemukan"));

        if (order.getStatus() == OrderStatus.DIBATALKAN) {
            throw new BusinessException("Pesanan yang dibatalkan tidak bisa dibayar");
        }

        BigDecimal remaining = order.getRemainingAmount();
        if (remaining.signum() <= 0) {
            throw new BusinessException("Pesanan sudah lunas");
        }

        if (amount == null) {
            throw new BusinessException("Nominal wajib diisi");
        }
        if (amount.signum() <= 0) {
            throw new BusinessException("Nominal harus lebih dari 0");
        }
        if (amount.stripTrailingZeros().scale() > 2) {
            throw new BusinessException("Nominal maksimal 2 angka di belakang koma");
        }
        if (amount.compareTo(remaining) > 0) {
            throw new BusinessException("Nominal melebihi sisa tagihan (Rp"
                    + remaining.stripTrailingZeros().toPlainString() + ")");
        }

        if (proofs.existsByOrderIdAndStatus(orderId, ProofStatus.MENUNGGU)) {
            throw new BusinessException("Masih ada bukti bayar yang menunggu verifikasi");
        }

        String cleanNote = (note == null || note.isBlank()) ? null : note.trim();
        if (cleanNote != null && cleanNote.length() > 255) {
            throw new BusinessException("Catatan maksimal 255 karakter");
        }

        FileStorageService.Stored stored = files.saveImage(image);
        PaymentProof proof = proofs.save(
                new PaymentProof(order, amount, stored.fileName(), stored.contentType(), cleanNote));
        order.getProofs().add(proof);
        return ProofResponse.from(proof);
    }

    @Transactional(readOnly = true)
    public List<ProofResponse> list(ProofStatus status) {
        return proofs.findAll().stream()
                .filter(p -> status == null || p.getStatus() == status)
                .sorted(Comparator.comparing(PaymentProof::getId).reversed())
                .map(ProofResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProofResponse> listForOrder(Long orderId) {
        return proofs.findByOrderIdOrderByIdDesc(orderId).stream()
                .map(ProofResponse::from)
                .toList();
    }

    // READ_COMMITTED: setelah menunggu kunci pesanan, status bukti dibaca yang terbaru.
    // Dengan bawaan MySQL (REPEATABLE READ) petugas kedua masih melihat status lama.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ProofResponse accept(Long proofId, String reviewer) {
        PaymentProof proof = lockedPending(proofId);

        // Ditandai DITERIMA lebih dulu, karena PaymentService menolak pembayaran
        // selama pesanan masih punya bukti yang MENUNGGU.
        proof.accept(reviewer);
        // memakai logika pembayaran T08, jadi aturan sisa tagihan tetap berlaku.
        // Kalau gagal (misalnya sudah dilunasi tunai), seluruh proses dibatalkan.
        paymentService.add(proof.getOrder().getId(), new PaymentRequest(
                proof.getAmount(), PaymentMethod.QRIS, "Bukti bayar #" + proof.getId()));

        proof.getOrder().setRepaymentCode(null);
        return ProofResponse.from(proof);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ProofResponse reject(Long proofId, String reason, String reviewer) {
        PaymentProof proof = lockedPending(proofId);
        proof.reject(reviewer, reason.trim());
        return ProofResponse.from(proof);
    }

    @Transactional(readOnly = true)
    public ImageData image(Long proofId) {
        PaymentProof proof = proofs.findById(proofId)
                .orElseThrow(() -> new NotFoundException("Bukti bayar tidak ditemukan"));
        // bukti dari pemesanan tanpa login menyimpan fotonya di tabel payment_proof_photos
        if (proof.getImageFile() == null) {
            return photos.findById(proofId)
                    .map(p -> new ImageData(p.getContent(), p.getContentType()))
                    .orElseThrow(() -> new NotFoundException("Foto tidak ditemukan"));
        }
        return new ImageData(files.load(proof.getImageFile()), proof.getImageType());
    }

    // kunci pesanan dulu, baru baca bukti, supaya dua petugas tidak memproses bukti yang sama
    private PaymentProof lockedPending(Long proofId) {
        Long orderId = proofs.findOrderIdById(proofId)
                .orElseThrow(() -> new NotFoundException("Bukti bayar tidak ditemukan"));
        orders.findByIdForUpdate(orderId)
                .orElseThrow(() -> new NotFoundException("Pesanan tidak ditemukan"));

        PaymentProof proof = proofs.findById(proofId)
                .orElseThrow(() -> new NotFoundException("Bukti bayar tidak ditemukan"));
        if (proof.getStatus() != ProofStatus.MENUNGGU) {
            throw new BusinessException("Bukti bayar ini sudah diperiksa");
        }
        return proof;
    }
}