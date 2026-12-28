package com.batchbite.backend;

import com.batchbite.backend.entity.*;
import com.batchbite.backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Memakai database dari application.properties. Semua data uji dibatalkan lagi setelah tiap test.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CustomerOrderTests {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};
    private static final String CONTACT = "0899-0000-1234-56";
    private static final RequestPostProcessor ADMIN = user("admin").roles("ADMIN");
    private static final RequestPostProcessor STAFF = user("staff").roles("STAFF");

    @Autowired MockMvc mvc;
    @Autowired PoPeriodRepository periods;
    @Autowired ProductRepository products;
    @Autowired CustomerRepository customers;
    @Autowired SalesOrderRepository orders;

    private PoPeriod period;
    private Product product;

    @BeforeEach
    void data() {
        period = period(0, 1);
        product = new Product();
        product.setName("Cireng Uji");
        product.setPrice(new BigDecimal("2500"));
        product = products.save(product);
    }

    private PoPeriod period(int openInDays, int closeInDays) {
        PoPeriod p = new PoPeriod();
        p.setName("PO Uji");
        p.setOpenDate(LocalDate.now().plusDays(openInDays));
        p.setCloseDate(LocalDate.now().plusDays(closeInDays));
        return periods.save(p);
    }

    private ResultActions send(PoPeriod to, String name, String contact, boolean downPayment, byte[] photo) throws Exception {
        String json = """
                {"periodId": %d, "name": "%s", "contact": "%s", "downPayment": %s,
                 "items": [{"productId": %d, "quantity": 3}]}
                """.formatted(to.getId(), name, contact, downPayment, product.getId());
        return mvc.perform(multipart("/api/public/orders")
                .file(new MockMultipartFile("data", "", "application/json", json.getBytes()))
                .file(new MockMultipartFile("photo", "bukti.jpg", "image/jpeg", photo)));
    }

    private SalesOrder ordered(boolean downPayment) throws Exception {
        send(period, "Budi", CONTACT, downPayment, JPEG).andExpect(status().isOk());
        return orders.findAll().stream().max(Comparator.comparing(SalesOrder::getId)).orElseThrow();
    }

    private String proofPath(SalesOrder order) {
        int last = order.getProofs().size() - 1;
        return "/api/orders/" + order.getId() + "/payment-proofs/" + order.getProofs().get(last).getId();
    }

    private ResultActions put(String path, String json, RequestPostProcessor as) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put(path)
                .with(as).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String repayment(String code, String contact) {
        return "{\"code\": \"%s\", \"contact\": \"%s\"}".formatted(code, contact);
    }

    private ResultActions lookup(String code, String contact) throws Exception {
        return mvc.perform(post("/api/public/repayments/lookup")
                .contentType(MediaType.APPLICATION_JSON).content(repayment(code, contact)));
    }

    @Test
    void formShowsActivePeriodAndProductsWithoutLogin() throws Exception {
        mvc.perform(get("/api/public/order-form"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(true))
                .andExpect(jsonPath("$.period.id").value(period.getId()))
                .andExpect(jsonPath("$.products[?(@.id == %d)].name".formatted(product.getId())).value("Cireng Uji"));
    }

    @Test
    void downPaymentIsHalfRoundedUpAndNotCountedUntilAccepted() throws Exception {
        send(period, "Budi", CONTACT, true, JPEG)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(7500))
                .andExpect(jsonPath("$.proofAmount").value(3750));
        SalesOrder order = orders.findAll().stream().max(Comparator.comparing(SalesOrder::getId)).orElseThrow();
        assertEquals(0, order.getPaidAmount().signum());

        // Pembayaran lain dan pembatalan ditahan selama bukti belum diperiksa
        mvc.perform(post("/api/orders/" + order.getId() + "/payments").with(STAFF)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"amount\": 100, \"method\": \"TUNAI\"}"))
                .andExpect(status().isBadRequest());
        put("/api/orders/" + order.getId() + "/status", "{\"status\": \"DIBATALKAN\"}", STAFF)
                .andExpect(status().isBadRequest());

        put(proofPath(order) + "/accept", "{\"amount\": 7501}", ADMIN).andExpect(status().isBadRequest());
        put(proofPath(order) + "/accept", "{\"amount\": 3750}", ADMIN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("SEBAGIAN"))
                .andExpect(jsonPath("$.payments[0].method").value("QRIS"))
                .andExpect(jsonPath("$.proofs[0].status").value("DITERIMA"))
                .andExpect(jsonPath("$.proofs[0].reviewedBy").value("admin"));
        put(proofPath(order) + "/accept", "{\"amount\": 3750}", ADMIN).andExpect(status().isBadRequest());
    }

    @Test
    void onlyAdminReviewsProofs() throws Exception {
        String path = proofPath(ordered(false));
        put(path + "/accept", "{\"amount\": 7500}", STAFF).andExpect(status().isForbidden());
        put(path + "/reject", "{\"reason\": \"x\"}", STAFF).andExpect(status().isForbidden());
        mvc.perform(get(path + "/photo")).andExpect(status().isUnauthorized());
        mvc.perform(get(path + "/photo").with(STAFF))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andExpect(content().bytes(JPEG));
    }

    @Test
    void rejectedProofCanBeSentAgainWithCodeAndContact() throws Exception {
        SalesOrder order = ordered(false);
        put(proofPath(order) + "/reject", "{\"reason\": \"Bukti tidak terbaca\"}", ADMIN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.repaymentCode").value(startsWith("BU-")));
        String code = order.getRepaymentCode();

        lookup(code.toLowerCase(), "+62 899 0000 1234 56")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.remainingAmount").value(7500))
                .andExpect(jsonPath("$.rejectReason").value("Bukti tidak terbaca"));
        lookup(code, "0811-1111-1111").andExpect(status().isBadRequest());

        mvc.perform(multipart("/api/public/repayments/proof")
                        .file(new MockMultipartFile("data", "", "application/json", repayment(code, CONTACT).getBytes()))
                        .file(new MockMultipartFile("photo", "b.jpg", "image/jpeg", JPEG)))
                .andExpect(status().isOk());
        assertEquals(2, order.getProofs().size());
        lookup(code, CONTACT).andExpect(status().isBadRequest());

        put(proofPath(order) + "/accept", "{\"amount\": 7500}", ADMIN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("LUNAS"));
        assertNull(order.getRepaymentCode());
    }

    @Test
    void rejectingCanCancelTheOrder() throws Exception {
        put(proofPath(ordered(false)) + "/reject", "{\"reason\": \"Tidak ditemukan\", \"cancelOrder\": true}", ADMIN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DIBATALKAN"))
                .andExpect(jsonPath("$.repaymentCode").isEmpty());
    }

    @Test
    void sameContactReusesCustomerAndKeepsTheirName() throws Exception {
        SalesOrder first = ordered(false);
        send(period, "Orang Lain", "+62 899-0000-1234-56", false, JPEG).andExpect(status().isOk());
        SalesOrder second = orders.findAll().stream().max(Comparator.comparing(SalesOrder::getId)).orElseThrow();
        assertEquals(first.getCustomer().getId(), second.getCustomer().getId());
        assertEquals("Budi", second.getCustomer().getName());
        assertEquals("Dipesan atas nama Orang Lain", second.getNote());
    }

    @Test
    void invalidOrdersAreRejected() throws Exception {
        send(period(1, 2), "Budi", CONTACT, false, JPEG).andExpect(status().isBadRequest());
        send(period(-3, -1), "Budi", CONTACT, false, JPEG).andExpect(status().isBadRequest());
        send(period, "", CONTACT, false, JPEG)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.name").value("Nama wajib diisi"));
        send(period, "Budi", "123", false, JPEG).andExpect(status().isBadRequest());
        send(period, "Budi", CONTACT, false, "<html>".getBytes())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Foto bukti bayar harus berupa JPG, PNG, atau WebP"));
    }
}
