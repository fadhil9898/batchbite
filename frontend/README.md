# BatchBite · Cireng 94 Naga — Front End (HTML, CSS, JavaScript)

Website untuk pelanggan, admin, dan staf dengan satu halaman masuk. Dibuat dengan HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa instalasi.

> Semua angka, nama pelanggan, dan transaksi di sini adalah **data contoh**, bukan data usaha asli.

## Cara menjalankan

1. Ekstrak folder `batchbite-web`.
2. Buka `index.html` dengan Chrome, Edge, atau Firefox (klik dua kali).
3. Masuk memakai salah satu akun contoh. Kata sandi semuanya `demo123`:

| Peran | Akun | Yang bisa dilakukan |
|---|---|---|
| Pelanggan | `sari@contoh.id` | Daftar akun, pesan PO, bayar (BNI, QRIS, DANA), kirim bukti, pantau status, ubah catatan pesanan, ubah profil |
| Admin | `admin@contoh.id` | Semua fitur toko, termasuk keuangan, laporan, pengguna, ubah pesanan, ubah transaksi, ubah produk dan bahan |
| Staf | `staf@contoh.id` | Pesanan, pembayaran, produksi, dan stok. Halaman keuangan dan pengguna menampilkan "Akses ditolak" |
| Staf nonaktif | `rani@contoh.id` | Untuk mencoba penolakan akun nonaktif |

Perubahan data contoh tersimpan di browser (localStorage). Untuk kembali ke data awal, masuk sebagai admin, buka **Profil dan sinkronisasi**, lalu pilih **Reset data contoh**.

Kalau ingin memakai server lokal: `python -m http.server 8000` di folder ini, lalu buka `http://localhost:8000`.

## Struktur folder

```
batchbite-web/
├── index.html              Halaman utama; memuat semua file di bawah
├── css/style.css           Font, reset dasar, fokus keyboard
├── assets/                 Logo, gambar QRIS, file font
└── js/
    ├── engine.js           Mesin tampilan kecil: template → DOM, event, komponen
    ├── data.js             Aturan bisnis + data contoh (BB.seed, BB.check, BB.apply)
    ├── views/
    │   ├── login-view.js     Template halaman masuk gabungan
    │   ├── pelanggan-view.js Template semua layar pelanggan
    │   └── admin-view.js     Template semua layar admin dan staf
    ├── pelanggan.js        Logika layar pelanggan (class PelangganApp)
    ├── admin.js            Logika layar admin dan staf (class AdminApp)
    └── app.js              Login gabungan (class App) dan titik awal aplikasi
```

## Cara kerja singkat

- Setiap komponen adalah class dengan `state`, `setState()`, dan `renderVals()`. `renderVals()` mengembalikan nilai yang dipakai template.
- Template memakai `{{nilai}}`, `<sc-if value="{{x}}">`, `<sc-for list="{{daftar}}" as="item">`, dan `onClick="{{fungsi}}"`. Penjelasan lengkapnya ada di kepala `js/engine.js`.
- Setiap perubahan data berjalan lewat operasi, misalnya `order.add`, `pay.add`, `claim.review`, `order.edit`, `fin.edit`. Operasi dicek dulu oleh `BB.check()`, baru diterapkan dengan `BB.apply()`. Pola ini sengaja dibuat sama dengan penulisan dokumen ke Cloud Firestore, supaya mudah dipindahkan.

## Menyambungkan ke Firebase nanti

Kode ini belum tersambung ke Firebase. Saat tim backend siap:

1. Simpan konfigurasi Firebase di file terpisah yang **tidak** masuk repository (misalnya `js/firebase-config.js` lalu daftarkan di `.gitignore`). Jangan menaruh kunci rahasia di kode.
2. Ganti `Store.load()` / `Store.save()` di `js/app.js` dengan pembacaan dan penulisan Firestore. Login contoh di `App.login()` diganti dengan Firebase Authentication.
3. Pembatasan akses (misalnya staf tidak bisa membaca keuangan) tetap harus diatur di Firestore Security Rules. Menyembunyikan menu di website hanya untuk kenyamanan.

## Yang sudah dicoba

Masuk dan keluar sebagai pelanggan, admin, dan staf; admin menerima bukti bayar pelanggan; membuat pesanan; mengisi catatan pesanan; memilih metode bayar DANA; membuka daftar pesanan dan mencari pesanan; tampilan lebar 1440 px dan layar HP 390 px. Belum diuji di Safari.
