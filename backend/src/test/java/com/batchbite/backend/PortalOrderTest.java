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
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Alur Fase 2: pelanggan dengan akun. Memakai database dari application.properties,
// data uji dibatalkan lagi setelah tiap test. Foto uji ditulis ke target/, bukan uploads/.
@SpringBootTest(properties = "app.upload-dir=target/test-uploads")
@AutoConfigureMockMvc
@Transactional
class PortalOrderTest {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};
    private static final RequestPostProcessor ADMIN = user("admin").roles("ADMIN");
    private static final RequestPostProcessor STAFF = user("staff").roles("STAFF");
    private static final RequestPostProcessor ANI = user("ani.uji@contoh.id").roles("PELANGGAN");
    private static final RequestPostProcessor BUDI = user("budi.uji@contoh.id").roles("PELANGGAN");

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired CustomerRepository customers;
    @Autowired PoPeriodRepository periods;
    @Autowired ProductRepository products;
    @Autowired SalesOrderRepository orders;

    private PoPeriod period;
    private Product product;

    @BeforeEach
    void data() {
        period = new PoPeriod();
        period.setName("PO Uji Portal");
        period.setOpenDate(LocalDate.now());
        period.setCloseDate(LocalDate.now().plusDays(1));
        period = periods.save(period);
        product = new Product();
        product.setName("Cireng Uji Portal");
        product.setPrice(new BigDecimal("2000"));
        product = products.save(product);
        account("ani.uji@contoh.id", "Ani Uji", "0899-1111-0001-01");
        account("budi.uji@contoh.id", "Budi Uji", "0899-1111-0002-02");
    }

    private void account(String email, String name, String contact) {
        Customer c = new Customer();
        c.setName(name);
        c.setContact(contact);
        User u = new User();
        u.setUsername(email);
        u.setName(name);
        u.setPassword("tidak-dipakai");
        u.setRole("PELANGGAN");
        u.setCustomer(customers.save(c));
        users.save(u);
    }

    private ResultActions put(String path, String json, RequestPostProcessor as) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.put(path).with(as)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    // 10 x 2000 = 20000
    private SalesOrder ordered() throws Exception {
        mvc.perform(post("/api/me/orders").with(ANI).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\": [{\"productId\": %d, \"quantity\": 10}]}".formatted(product.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.customerName").value("Ani Uji"))
                .andExpect(jsonPath("$.order.periodId").value(period.getId()))
                .andExpect(jsonPath("$.order.totalAmount").value(20000));
        return orders.findAll().stream().max(Comparator.comparing(SalesOrder::getId)).orElseThrow();
    }

    private ResultActions upload(SalesOrder order, String amount, byte[] photo, RequestPostProcessor as) throws Exception {
        return mvc.perform(multipart("/api/me/orders/" + order.getId() + "/proofs")
                .file(new MockMultipartFile("image", "bukti.jpg", "image/jpeg", photo))
                .param("amount", amount).with(as));
    }

    private Long lastProof(SalesOrder order) {
        return order.getProofs().get(order.getProofs().size() - 1).getId();
    }

    @Test
    void adminAcceptsProofAndPaymentIsCountedOnce() throws Exception {
        SalesOrder order = ordered();
        upload(order, "10000", JPEG, ANI).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("MENUNGGU"));
        assertEquals(0, order.getPaidAmount().signum());
        upload(order, "10000", JPEG, ANI).andExpect(status().isBadRequest());

        String path = "/api/proofs/" + lastProof(order) + "/accept";
        mvc.perform(MockMvcRequestBuilders.put(path).with(ANI)).andExpect(status().isForbidden());
        mvc.perform(MockMvcRequestBuilders.put(path).with(STAFF)).andExpect(status().isForbidden());
        mvc.perform(MockMvcRequestBuilders.put(path).with(ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DITERIMA"))
                .andExpect(jsonPath("$.reviewedBy").value("admin"));
        mvc.perform(MockMvcRequestBuilders.put(path).with(ADMIN)).andExpect(status().isBadRequest());

        mvc.perform(get("/api/orders/" + order.getId()).with(STAFF))
                .andExpect(jsonPath("$.paidAmount").value(10000))
                .andExpect(jsonPath("$.paymentStatus").value("SEBAGIAN"))
                .andExpect(jsonPath("$.payments.length()").value(1))
                .andExpect(jsonPath("$.payments[0].method").value("QRIS"));
        upload(order, "10001", JPEG, ANI).andExpect(status().isBadRequest());
    }

    @Test
    void rejectedProofIsVisibleAndCanBeSentAgainWithoutCode() throws Exception {
        SalesOrder order = ordered();
        upload(order, "20000", JPEG, ANI).andExpect(status().isOk());
        String path = "/api/proofs/" + lastProof(order) + "/reject";
        put(path, "{\"reason\": \" \"}", ADMIN).andExpect(status().isBadRequest());
        put(path, "{\"reason\": \"Foto buram\"}", ADMIN)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("DITOLAK"));

        mvc.perform(get("/api/me/orders").with(ANI))
                .andExpect(jsonPath("$[0].proofs[0].rejectReason").value("Foto buram"));
        upload(order, "20000", JPEG, ANI).andExpect(status().isOk());
        mvc.perform(MockMvcRequestBuilders.put("/api/proofs/" + lastProof(order) + "/accept").with(ADMIN))
                .andExpect(status().isOk());
        mvc.perform(get("/api/me/orders").with(ANI))
                .andExpect(jsonPath("$[0].order.paymentStatus").value("LUNAS"));
    }

    @Test
    void customerCancelsOnlyWhenNothingIsPaidOrPending() throws Exception {
        SalesOrder order = ordered();
        String cancel = "/api/me/orders/" + order.getId() + "/cancel";
        upload(order, "5000", JPEG, ANI).andExpect(status().isOk());
        put(cancel, "", ANI).andExpect(status().isBadRequest());
        put("/api/proofs/" + lastProof(order) + "/reject", "{\"reason\": \"Salah nominal\"}", ADMIN)
                .andExpect(status().isOk());
        put(cancel, "", ANI).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.status").value("DIBATALKAN"));
        upload(order, "5000", JPEG, ANI).andExpect(status().isBadRequest());

        SalesOrder paid = ordered();
        upload(paid, "5000", JPEG, ANI).andExpect(status().isOk());
        put("/api/proofs/" + lastProof(paid) + "/accept", "", ADMIN).andExpect(status().isOk());
        put("/api/me/orders/" + paid.getId() + "/cancel", "", ANI).andExpect(status().isBadRequest());
    }

    @Test
    void otherCustomersCannotSeeOrTouchTheOrder() throws Exception {
        SalesOrder order = ordered();
        upload(order, "20000", JPEG, BUDI).andExpect(status().isNotFound());
        put("/api/me/orders/" + order.getId() + "/cancel", "", BUDI).andExpect(status().isNotFound());
        upload(order, "20000", JPEG, ANI).andExpect(status().isOk());
        mvc.perform(get("/api/me/proofs/" + lastProof(order) + "/image").with(BUDI)).andExpect(status().isNotFound());
        mvc.perform(get("/api/me/orders").with(BUDI)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/orders").with(ANI)).andExpect(status().isForbidden());
        mvc.perform(get("/api/me/orders").with(STAFF)).andExpect(status().isForbidden());
        mvc.perform(get("/api/me/orders")).andExpect(status().isUnauthorized());
    }

    @Test
    void photoIsCheckedAndReadableFromBothEndpoints() throws Exception {
        SalesOrder order = ordered();
        upload(order, "20000", "<html>".getBytes(), ANI).andExpect(status().isBadRequest());
        byte[] big = new byte[3 * 1024 * 1024 + 1];
        System.arraycopy(JPEG, 0, big, 0, 3);
        upload(order, "20000", big, ANI).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Ukuran foto maksimal 3 MB"));
        upload(order, "20000", JPEG, ANI).andExpect(status().isOk());

        Long id = lastProof(order);
        mvc.perform(get("/api/me/proofs/" + id + "/image").with(ANI)).andExpect(content().bytes(JPEG));
        mvc.perform(get("/api/proofs/" + id + "/image").with(ADMIN)).andExpect(content().bytes(JPEG));
        mvc.perform(get("/api/orders/" + order.getId() + "/payment-proofs/" + id + "/photo").with(STAFF))
                .andExpect(content().contentType("image/jpeg")).andExpect(content().bytes(JPEG));
    }

    @Test
    void publicCatalogShowsOnlyActiveProductsAndOpenPeriods() throws Exception {
        product.setActive(false);
        products.save(product);
        period.setStatus(PeriodStatus.CLOSED);
        periods.save(period);
        mvc.perform(get("/api/public/products")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)]".formatted(product.getId())).isEmpty());
        mvc.perform(get("/api/public/periods")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)]".formatted(period.getId())).isEmpty());
    }
}