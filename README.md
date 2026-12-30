# BatchBite

Aplikasi web untuk mengelola preorder (PO), produksi, stok, dan pembayaran
usaha **Cireng 94 Naga**. Proyek tugas besar Rekayasa Perangkat Lunak.

| Bagian | Teknologi |
|---|---|
| Frontend | React (Vite), JavaScript |
| Backend | Java, Spring Boot (REST API) |
| Database | MySQL |
| Autentikasi | Spring Security + JWT |

Dokumentasi endpoint ada di [API.md](API.md).

> Status: dalam pengembangan. Fitur yang sudah ada di backend: login, produk, bahan baku, pelanggan,
> periode PO, pesanan, pembayaran, mutasi dan penyesuaian stok, riwayat stok, rekap produksi,
> riwayat penjualan dengan filter, otorisasi per peran, akun pelanggan, pemesanan oleh pelanggan, dan bukti bayar.
>
> Layar yang sudah ada di frontend: Masuk, Pesanan (daftar, input, dan rincian), Rekap produksi, Stok,
> Produk, Pelanggan, Riwayat penjualan, dan Periode PO (khusus Admin). Pembayaran, status, dan isi
> pesanan yang masih Baru diatur dari rincian pesanan.
>
> Pelanggan harus daftar atau masuk dulu sebelum mengisi pesanan. `http://localhost:5173` langsung
> membuka halaman pesan: yang belum masuk diarahkan ke Masuk atau Daftar, lalu kembali ke form.
> `#pesan` berisi halaman awal dan kirim ulang bukti bayar dengan kode (untuk pesanan lama tanpa
> akun). Admin menerima atau menolak bukti dari rincian pesanan. Admin dan Staf masuk lewat
> `http://localhost:5173/#masuk`.

## Struktur repo

```
batchbite/
  backend/    Spring Boot (API dan akses database)
  frontend/   React (tampilan)
  database/   Skrip data contoh
  API.md      Kontrak endpoint
```

## Yang perlu dipasang

- **JDK 17 atau lebih baru** (cek: `java -version`)
- **Node.js LTS** (cek: `node -v` dan `npm -v`)
- **MySQL** (cek: `mysql --version`)
- **Git**
- Maven tidak perlu dipasang terpisah, karena sudah ada `mvnw` / `mvnw.cmd` di folder `backend`.

## Menjalankan backend

1. Buat database di MySQL:
   ```sql
   CREATE DATABASE batchbite;
   ```
2. Salin file konfigurasi contoh. Dari folder `backend/src/main/resources/`:
   ```
   copy application.properties.example application.properties
   ```
   (Mac/Linux: `cp application.properties.example application.properties`)
3. Buka `application.properties` dan isi semua nilai yang masih kosong:

   | Kunci | Isi |
         |---|---|
   | `spring.datasource.username` | username MySQL (biasanya `root`) |
   | `spring.datasource.password` | password MySQL kamu |
   | `app.jwt.secret` | teks acak, **minimal 32 karakter** |
   | `app.seed.admin-password` | password akun `admin@batchbite.id`, **minimal 8 karakter** |
   | `app.seed.staff-password` | password akun `staf@batchbite.id`, **minimal 8 karakter** |
   | `app.seed.customer-password` | password akun contoh `pelanggan@batchbite.id`. Kosongkan kalau tidak perlu |

   `application.properties` sudah ada di `.gitignore`. **Jangan pernah di-commit.**
4. Jalankan dari folder `backend`:
   ```
   mvnw.cmd spring-boot:run
   ```
   (Mac/Linux: `./mvnw spring-boot:run`) atau jalankan lewat IntelliJ IDEA.
5. Backend aktif di `http://localhost:8080`. Cek di browser: `http://localhost:8080/api/ping`
   harus menampilkan `ok`.

Saat pertama dijalankan, tabel dibuat otomatis, dan akun awal dibuat: `admin@batchbite.id` (ADMIN),
`staf@batchbite.id` (STAFF), dan `pelanggan@batchbite.id` (PELANGGAN, kalau password-nya diisi), dengan password dari `application.properties`.

### Mengisi data contoh (opsional)

Setelah backend pernah dijalankan satu kali pada database baru, isi produk, bahan baku, pelanggan, periode,
pesanan, dan pembayaran contoh dari folder utama repo:

```
mysql -u root -p batchbite < database/data-contoh.sql
```

Jalankan satu kali saja. Password akun tidak ada di skrip ini karena berasal dari `application.properties`.

## Menjalankan frontend

Dari folder `frontend`:

```
npm install
npm run dev
```

Buka `http://localhost:5173/#masuk`, lalu login dengan `admin@batchbite.id` atau `staf@batchbite.id`.

Backend harus sedang berjalan. Alamat API bawaannya `http://localhost:8080`. Kalau backend ada di
alamat lain, buat file `frontend/.env.local` berisi:

```
VITE_API_URL=http://alamat-backend:8080
```

File `.env.local` tidak ikut di-commit.

> Backend hanya mengizinkan permintaan dari `http://localhost:5173` (CORS). Kalau Vite
> pindah ke port lain karena 5173 terpakai, panggilan API akan gagal. Tutup proses Vite
> yang lama lalu jalankan ulang.

## Masalah yang sering muncul

| Gejala | Kemungkinan penyebab |
|---|---|
| Backend langsung mati saat start | Ada nilai di `application.properties` yang masih kosong, atau password MySQL salah |
| Error "Unknown database 'batchbite'" | Database belum dibuat (langkah 1) |
| Login selalu gagal dengan pesan validasi | Password minimal 8 karakter |
| Semua panggilan API gagal dari browser | Vite pindah port (lihat catatan CORS), atau backend belum jalan |
| `mvnw` / `node` "not recognized" | Tutup dan buka lagi terminal setelah memasang alat |
| Aksi ditolak dengan status 403 saat login sebagai Staf | Memang dibatasi, lihat bagian "Akun dan peran". Masuk sebagai Admin untuk mengubah data master |
| Error "Data truncated" saat penyesuaian stok | Database lama: jalankan `ALTER TABLE stock_movements MODIFY COLUMN movement_type ENUM('MASUK','KELUAR','PENYESUAIAN') NOT NULL;`. Database baru tidak perlu |
| Error "image_file cannot be null" atau "doesn't have a default value" saat pesan tanpa login | Database lama: jalankan `ALTER TABLE payment_proofs MODIFY image_file VARCHAR(255) NULL, MODIFY image_type VARCHAR(255) NULL;`. Database baru tidak perlu |

## Aturan kerja tim

- `git pull` sebelum mulai bekerja, commit kecil dan sering.
- Frontend dikerjakan di `frontend/`, backend di `backend/`.
- Beri tahu di grup kalau mengubah `frontend/src/api.js` atau konfigurasi bersama.
- Jangan commit password, kunci JWT, atau file `.env` dan `.env.local`.
- Jangan commit isi `backend/uploads/`, karena berisi foto pembayaran pelanggan (sudah ada di `.gitignore`).
- Perhitungan penting (total tagihan, sisa bayar, stok) dilakukan di backend, bukan di frontend.

## Akun dan peran

Ada tiga peran. Dosen yang menguji sebaiknya mencoba semuanya. `PELANGGAN` hanya bisa membuka pesanan dan
bukti bayarnya sendiri (`/api/me`), jadi tidak ada di tabel ini.

| Aksi | ADMIN | STAFF |
|---|---|---|
| Melihat semua data, rekap produksi, stok menipis | ya | ya |
| Membuat dan mengubah pesanan | ya | ya |
| Mencatat pembayaran, mutasi stok, dan penyesuaian stok | ya | ya |
| Menambah dan mengubah produk (harga), bahan baku, pelanggan, periode PO | ya | tidak |
| Membatalkan pembayaran | ya | tidak |
| Melihat bukti bayar dan membuat kode bayar ulang | ya | ya |
| Menerima atau menolak bukti bayar | ya | tidak |

Aksi yang tidak diizinkan dijawab backend dengan status 403. Aturan ini dijaga di backend,
bukan hanya dengan menyembunyikan tombol di tampilan.

## Di luar cakupan versi ini

- Keuangan dasar dan laba-rugi (INO-02): dipotong dari versi ini, tidak ada endpoint maupun halamannya.
- Konversi satuan `porsi` ke `potong` pada rekap produksi: produk dihitung apa adanya.
- Integrasi WhatsApp dan payment gateway: bukti bayar diperiksa manual oleh Admin, dan kode bayar ulang
  dikirim sendiri ke pelanggan.
- Kuota per periode dan pembatasan jumlah kiriman (rate limit) di halaman pelanggan.
  Pasang rate limit sebelum halaman ini dibuka ke internet, karena siapa pun bisa mengirim foto.