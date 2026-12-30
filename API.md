# API BatchBite

Dokumen kontrak endpoint untuk tim frontend. Diperbarui setiap ada endpoint baru.

- **Base URL:** `http://localhost:8080`
- **Format:** JSON (`Content-Type: application/json`)
- **Terakhir diperbarui:** sampai T12 (login, produk, bahan baku, pelanggan, periode PO, pesanan, pembayaran, mutasi dan penyesuaian stok, riwayat stok, rekap produksi, otorisasi per peran, filter riwayat penjualan), ditambah akun pelanggan (Fase 1), pesanan dan bukti bayar dari akun pelanggan (Fase 2), dan pemesanan tanpa login

## Aturan umum

### Autentikasi
Semua endpoint **kecuali** `/api/ping`, `/api/auth/login`, `/api/auth/register`, dan `/api/public/**` memerlukan token.

Kirim di header:

```http
Authorization: Bearer <token>
```

Token didapat dari login. Token tanpa header, salah, atau kedaluwarsa menghasilkan **401**.

### Kode status

| Kode | Arti |
|---|---|
| 200 | Berhasil (termasuk saat membuat data baru) |
| 400 | Data tidak valid atau melanggar aturan bisnis. Body berisi field `message` |
| 401 | Belum login, token salah, atau token kedaluwarsa. Selain dari login, body tidak berisi `message` |
| 403 | Sudah login, tapi peran tidak diizinkan untuk aksi ini. Lihat bagian "Peran pengguna" |
| 404 | Data dengan `id` itu tidak ditemukan |

### Bentuk error validasi (400)

Body berisi pesan per field, ditambah `message` yang berisi pesan pertama. Tampilkan `message` ke pengguna.

```json
{
  "price": "Harga tidak boleh negatif",
  "message": "Harga tidak boleh negatif"
}
```

Error format JSON yang rusak: `{ "message": "Format data tidak valid" }`.

Parameter query yang salah tipe atau nilai (misalnya `periodId=abc`, `from=abc`, `status=XYZ`): `{ "message": "Parameter tidak valid" }`.

Pelanggaran aturan bisnis (misalnya periode PO sudah ditutup) hanya berisi `message`:

```json
{ "message": "Periode PO sudah ditutup" }
```

### Ditolak karena peran (403)

Body tidak berisi `message` (hanya `status`, `error`, dan `path`), jadi frontend menampilkan teksnya sendiri.

Izin dicek **sebelum** validasi dan sebelum data dicari. Jadi `STAFF` yang memanggil endpoint khusus `ADMIN` selalu mendapat 403, bukan 400 atau 404, apa pun isi permintaannya.

### Penonaktifan, bukan penghapusan
Tidak ada endpoint `DELETE`. Data dinonaktifkan dengan mengirim `active: false` lewat `PUT`.

Pembayaran yang salah tidak dihapus, tetapi dibatalkan lewat endpoint khusus (lihat bagian Pembayaran).

### Aturan `PUT`
Kirim **objek lengkap**. Field `active` yang tidak dikirim dianggap `true`, sehingga data nonaktif bisa aktif lagi tanpa sengaja. Field `id` dan `createdAt` diabaikan saat `PUT`.

---

## Cek koneksi

### `GET /api/ping`
Tanpa token. Respons: teks `ok`.

---

## Autentikasi

### `POST /api/auth/login`
Tanpa token. `username` berisi **email** (huruf besar kecil tidak dibedakan).

Request:

```json
{ "username": "admin@batchbite.id", "password": "passwordmu" }
```

Validasi: `username` 3-50 karakter, `password` 8-72 karakter.

Respons 200:

```json
{ "token": "eyJhbGciOi...", "username": "admin@batchbite.id", "role": "ADMIN", "name": "Admin 94 Naga" }
```

`role` bernilai `ADMIN`, `STAFF`, atau `PELANGGAN`. Frontend memakainya untuk memilih tampilan, tetapi yang menjaga izin tetap backend.

Respons 401 (email atau password salah, atau akun nonaktif):

```json
{ "message": "Email atau password salah" }
```

Simpan `token` dan kirim di header `Authorization` untuk semua permintaan berikutnya.

### `POST /api/auth/register`
Tanpa token. Pelanggan mendaftar sendiri dan langsung masuk.

Request:

```json
{ "name": "Bima Satria", "email": "bima@contoh.id", "contact": "0855-5555-0104", "password": "Rahasia123" }
```

| Field | Tipe | Aturan |
|---|---|---|
| `name` | string | wajib, maksimal 100 karakter |
| `email` | string | wajib, format email, maksimal 50 karakter, belum terdaftar |
| `contact` | string | wajib, minimal 9 angka, maksimal 30 karakter, belum dipakai pelanggan lain |
| `password` | string | wajib, 8-72 karakter |

Respons 200: sama dengan login, dengan `role` `PELANGGAN`. Data pelanggan ikut dibuat.

400 jika email sudah terdaftar atau kontak sudah dipakai. Kontak yang sama **tidak** digabung otomatis, supaya orang lain tidak bisa melihat pesanan milik nomor itu.

### `GET /api/auth/me`
Semua peran. Respons 200:

```json
{ "username": "bima@contoh.id", "role": "PELANGGAN", "name": "Bima Satria" }
```

Dipakai untuk mengecek token masih valid. 401 jika akun sudah nonaktif.

---

## Produk (`/api/products`)

Objek produk:

```json
{
  "id": 1,
  "name": "Cireng Ayam",
  "price": 2000,
  "unit": "potong",
  "active": true,
  "createdAt": "2026-12-20T10:30:00"
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `name` | string | wajib, maksimal 255 karakter |
| `price` | angka | wajib, tidak boleh negatif |
| `unit` | string | wajib, bawaan `potong`, maksimal 255 karakter |
| `active` | boolean | bawaan `true` |

### `GET /api/products`
Semua yang login. Query (opsional):
- `q` : cari sebagian nama (tidak membedakan huruf besar kecil)
- `includeInactive` : `true` untuk ikut menampilkan yang nonaktif (bawaan `false`)

Respons 200: array produk.

### `POST /api/products`
**Hanya `ADMIN`.** Body: objek produk tanpa `id`. Respons 200: produk yang tersimpan (dengan `id`).

### `PUT /api/products/{id}`
**Hanya `ADMIN`.** Body: objek produk lengkap. Field yang diubah: `name`, `price`, `unit`, `active`.

Respons 200: produk setelah diubah. 404 jika `id` tidak ada.

> Mengubah `price` tidak mengubah pesanan yang sudah dibuat (harga di pesanan adalah snapshot).

---

## Bahan baku (`/api/ingredients`)

Objek bahan baku:

```json
{
  "id": 1,
  "name": "Tepung tapioka",
  "unit": "kg",
  "minStock": 5,
  "stockBalance": 0,
  "active": true,
  "createdAt": "2026-12-20T10:35:00"
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `name` | string | wajib, maksimal 255 karakter |
| `unit` | string | wajib (kg, liter, pcs, dan sebagainya), maksimal 255 karakter |
| `minStock` | angka | wajib, tidak boleh negatif. Batas stok menipis |
| `stockBalance` | angka | **hanya baca**. Saldo stok, lihat catatan di bawah |
| `active` | boolean | bawaan `true` |

> **`stockBalance` tidak bisa diubah lewat `POST` atau `PUT` bahan baku.** Saat `POST` selalu dimulai dari 0, dan `PUT` mengabaikan field ini. Saldo hanya berubah lewat endpoint mutasi dan penyesuaian stok (bagian "Stok bahan baku"), supaya setiap perubahan tercatat riwayatnya.

### `GET /api/ingredients`
Semua yang login. Query dan respons sama seperti produk (`q`, `includeInactive`).

### `POST /api/ingredients`
**Hanya `ADMIN`.** Body: objek bahan baku tanpa `id`. Respons 200: bahan baku yang tersimpan.

### `PUT /api/ingredients/{id}`
**Hanya `ADMIN`.** Field yang diubah: `name`, `unit`, `minStock`, `active`. Respons 200, atau 404.

---

## Stok bahan baku

Semua endpoint di bagian ini terbuka untuk `ADMIN` dan `STAFF`.

Setiap perubahan saldo tercatat sebagai satu baris riwayat dengan bentuk yang sama:

```json
{
  "id": 1,
  "ingredientId": 1,
  "ingredientName": "Tepung tapioka",
  "unit": "kg",
  "type": "MASUK",
  "quantity": 10,
  "balanceAfter": 10,
  "note": "beli awal",
  "createdAt": "2026-12-27T08:00:00"
}
```

| Field | Arti |
|---|---|
| `type` | `MASUK`, `KELUAR`, atau `PENYESUAIAN` |
| `quantity` | Jumlah mutasi. Untuk `PENYESUAIAN`, ini **selisih** dan bisa negatif (saldo berkurang) |
| `balanceAfter` | Saldo bahan baku tepat setelah mutasi ini |
| `note` | Catatan. Untuk `PENYESUAIAN`, ini alasan penyesuaian |

### `POST /api/ingredients/{id}/stock-movements`
Mencatat stok masuk atau keluar. Saldo (`stockBalance`) ikut berubah.

Request:

```json
{ "type": "MASUK", "quantity": 10, "note": "beli awal" }
```

| Field | Tipe | Aturan |
|---|---|---|
| `type` | string | wajib: `MASUK` atau `KELUAR` |
| `quantity` | angka | wajib, lebih dari 0, maksimal 2 angka di belakang koma |
| `note` | string | opsional, maksimal 255 karakter |

Respons 200: satu baris riwayat (bentuk di atas).

Ditolak 400 jika:
- `KELUAR` melebihi saldo (saldo tidak boleh negatif; hasil tepat 0 boleh)
- bahan baku sudah nonaktif
- `type` bernilai `PENYESUAIAN` (gunakan endpoint penyesuaian)

404 jika bahan baku tidak ada. Mutasi yang ditolak tidak tercatat.

### `POST /api/ingredients/{id}/stock-adjustments`
Menyesuaikan saldo dengan **hasil hitung fisik**. Server menghitung selisihnya sendiri.

Request:

```json
{ "countedBalance": 8, "reason": "hitung fisik, tumpah" }
```

| Field | Tipe | Aturan |
|---|---|---|
| `countedBalance` | angka | wajib, tidak boleh negatif, maksimal 2 angka di belakang koma. Saldo hasil hitung fisik |
| `reason` | string | wajib (tidak boleh kosong atau spasi saja), maksimal 255 karakter |

Respons 200: satu baris riwayat dengan `type` `PENYESUAIAN`. Contoh: saldo sistem 10, `countedBalance` 8, maka `quantity` **-2**, `balanceAfter` 8, dan `note` berisi alasan.

Ditolak 400 jika:
- `countedBalance` sama dengan saldo sistem (tidak ada yang perlu disesuaikan)
- bahan baku sudah nonaktif

404 jika bahan baku tidak ada.

### `GET /api/ingredients/{id}/stock-movements`
Riwayat mutasi satu bahan baku, **terbaru dulu**. Mutasi yang ditolak tidak muncul.

Query (opsional):
- `type` : `MASUK`, `KELUAR`, atau `PENYESUAIAN`. Nilai lain menghasilkan 400

Respons 200: array baris riwayat. 404 jika bahan baku tidak ada.

Riwayat bahan baku yang sudah nonaktif tetap bisa dilihat.

### `GET /api/ingredients/low-stock`
Bahan baku **aktif** yang `stockBalance` kurang dari atau sama dengan `minStock`, urut nama.

Respons 200: array objek bahan baku (bentuk sama dengan `GET /api/ingredients`).

> Bahan baku dengan `minStock` 0 dan saldo 0 ikut tampil, karena 0 kurang dari atau sama dengan 0.

---

## Pelanggan (`/api/customers`)

Objek pelanggan:

```json
{
  "id": 1,
  "name": "Budi",
  "contact": "08123456789",
  "active": true,
  "createdAt": "2026-12-20T10:40:00"
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `name` | string | wajib, maksimal 255 karakter |
| `contact` | string | wajib, maksimal 255 karakter |
| `active` | boolean | bawaan `true` |

### `GET /api/customers`
Semua yang login. Query dan respons sama seperti produk (`q`, `includeInactive`).

### `POST /api/customers`
**Hanya `ADMIN`.** Body: objek pelanggan tanpa `id`. Respons 200: pelanggan yang tersimpan.

### `PUT /api/customers/{id}`
**Hanya `ADMIN`.** Field yang diubah: `name`, `contact`, `active`. Respons 200, atau 404.

---

## Periode PO (`/api/po-periods`)

Objek periode:

```json
{
  "id": 1,
  "name": "PO Minggu 4 Des",
  "openDate": "2026-12-21",
  "closeDate": "2026-12-27",
  "status": "OPEN",
  "createdAt": "2026-12-21T09:00:00"
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `name` | string | wajib, maksimal 255 karakter |
| `openDate` | tanggal | wajib, format `YYYY-MM-DD` |
| `closeDate` | tanggal | wajib, tidak boleh sebelum `openDate` |
| `status` | string | `OPEN` atau `CLOSED`. Saat `POST` bawaan `OPEN`. Saat `PUT`, jika tidak dikirim, status tidak berubah |

### `GET /api/po-periods`
Semua yang login. Semua periode, terbaru dulu. Respons 200: array periode.

### `GET /api/po-periods/{id}`
Semua yang login. Respons 200: satu periode, atau 404.

### `POST /api/po-periods`
**Hanya `ADMIN`.** Body: `name`, `openDate`, `closeDate`, `status` (opsional). Respons 200: periode yang tersimpan.

### `PUT /api/po-periods/{id}`
**Hanya `ADMIN`.** Body: objek lengkap. Respons 200, atau 404. Dipakai juga untuk menutup periode (`"status": "CLOSED"`).

> Status diubah manual. Periode **tidak** tertutup otomatis saat lewat `closeDate`.

---

## Pesanan (`/api/orders`)

Semua endpoint pesanan terbuka untuk `ADMIN` dan `STAFF`.

Request untuk `POST` dan `PUT` (objek lengkap):

```json
{
  "customerId": 1,
  "periodId": 1,
  "note": "ambil sore",
  "items": [
    { "productId": 1, "quantity": 5 }
  ]
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `customerId` | angka | wajib, pelanggan harus ada dan aktif |
| `periodId` | angka | wajib, periode harus ada dan `OPEN` |
| `note` | string | opsional, maksimal 255 karakter |
| `items` | array | wajib, minimal 1 produk |
| `items[].productId` | angka | wajib, produk harus ada dan aktif (untuk produk yang baru ditambahkan) |
| `items[].quantity` | angka | wajib, bilangan bulat 1 sampai 100000. Pecahan seperti `2.5` ditolak 400 |

Respons (satu pesanan):

```json
{
  "id": 1,
  "customerId": 1,
  "customerName": "Budi",
  "periodId": 1,
  "periodName": "PO Minggu 4 Des",
  "status": "BARU",
  "totalAmount": 10000,
  "note": "ambil sore",
  "createdAt": "2026-12-21T09:10:00",
  "updatedAt": "2026-12-21T09:10:00",
  "items": [
    {
      "productId": 1,
      "productName": "Cireng Ayam",
      "unit": "potong",
      "quantity": 5,
      "unitPrice": 2000,
      "subtotal": 10000
    }
  ],
  "paidAmount": 3000,
  "remainingAmount": 7000,
  "paymentStatus": "SEBAGIAN",
  "payments": [
    {
      "id": 1,
      "amount": 3000,
      "method": "TRANSFER",
      "note": "DP",
      "paidAt": "2026-12-21T10:00:00",
      "active": true,
      "type": "UANG_MUKA",
      "voidedAt": null,
      "voidReason": null
    }
  ],
  "proofs": [
    {
      "id": 1,
      "amount": 3000,
      "status": "DITERIMA",
      "rejectReason": null,
      "createdAt": "2026-12-21T09:10:00",
      "reviewedAt": "2026-12-21T10:00:00",
      "reviewedBy": "admin"
    }
  ],
  "repaymentCode": null
}
```

`status` bernilai `BARU`, `DIPRODUKSI`, `SELESAI`, atau `DIBATALKAN`.

Field pembayaran di respons (semua **hanya baca**, dihitung server):

| Field | Arti |
|---|---|
| `paidAmount` | Total pembayaran yang masih berlaku (yang dibatalkan tidak dihitung) |
| `remainingAmount` | `totalAmount` dikurangi `paidAmount`. Ini sisa tagihan (piutang) |
| `paymentStatus` | `BELUM_BAYAR`, `SEBAGIAN`, atau `LUNAS` |
| `payments` | Riwayat pembayaran, urut dari yang pertama, termasuk yang dibatalkan |
| `proofs` | Bukti bayar dari pelanggan, urut dari yang pertama. `status`: `MENUNGGU`, `DITERIMA`, `DITOLAK`. Belum dihitung sebagai pembayaran sampai diterima |
| `repaymentCode` | Kode untuk mengirim bukti baru, atau `null` |

### `GET /api/orders`
Daftar pesanan sekaligus riwayat penjualan. Semua filter **opsional** dan bisa digabung.

| Query | Arti |
|---|---|
| `periodId` | Hanya pesanan di periode itu |
| `status` | Hanya pesanan dengan status itu (`BARU`, `DIPRODUKSI`, `SELESAI`, `DIBATALKAN`) |
| `paymentStatus` | Hanya pesanan dengan status bayar itu (`BELUM_BAYAR`, `SEBAGIAN`, `LUNAS`). Berguna untuk melihat piutang |
| `from` | Tanggal pesanan dibuat, **mulai** dari tanggal ini (inklusif). Format `YYYY-MM-DD` |
| `to` | Tanggal pesanan dibuat, **sampai** tanggal ini (inklusif). Format `YYYY-MM-DD` |
| `q` | Cari sebagian nama pelanggan (tidak membedakan huruf besar kecil) |

Respons 200: array pesanan, terbaru dulu. 400 jika `from` setelah `to`, atau nilai parameter tidak valid.

### `GET /api/orders/{id}`
Respons 200: satu pesanan, atau 404.

### `POST /api/orders`
Respons 200: pesanan yang tersimpan, dengan status `BARU`.

### `PUT /api/orders/{id}`
Mengubah pelanggan, periode, catatan, dan isi pesanan. **Hanya bisa saat status `BARU`**, selain itu 400.

Ditolak 400 juga jika total baru lebih kecil dari pembayaran yang sudah masuk.

### `PUT /api/orders/{id}/status`
Body:

```json
{ "status": "DIPRODUKSI" }
```

Respons 200: pesanan setelah diubah. 400 jika perpindahan status tidak diizinkan.

### Aturan pesanan
- `unitPrice`, `subtotal`, dan `totalAmount` **dihitung server**. Harga yang dikirim frontend diabaikan.
- Harga di item adalah **snapshot**. Mengubah harga produk tidak mengubah pesanan lama.
- Saat pesanan diedit, produk yang sudah ada di pesanan tetap berharga lama, sedangkan produk yang baru ditambahkan memakai harga sekarang. Produk yang dikeluarkan lalu dimasukkan lagi pada edit berikutnya dianggap produk baru.
- Pesanan baru, atau pesanan yang dipindah periode, hanya boleh masuk periode `OPEN`.
- Satu produk tidak boleh muncul dua kali di `items`.
- Perpindahan status yang diizinkan:
  - `BARU` ke `DIPRODUKSI`
  - `DIPRODUKSI` ke `SELESAI`
  - `BARU` atau `DIPRODUKSI` ke `DIBATALKAN`
  - `SELESAI` dan `DIBATALKAN` adalah status akhir
- Pesanan yang masih punya pembayaran berlaku **tidak bisa** dibatalkan (400). Batalkan pembayarannya dulu.
- Pesanan yang punya bukti bayar `MENUNGGU` juga tidak bisa dibatalkan (400). Periksa buktinya dulu.

---

## Pembayaran (`/api/orders/{orderId}/payments`)

Dua endpoint ini mengembalikan **pesanan lengkap** (bentuk sama dengan `GET /api/orders/{id}`), jadi total, sisa tagihan, dan riwayat pembayaran langsung terbarui. Tidak ada `GET` terpisah: daftar pembayaran ada di field `payments` pada pesanan.

### `POST /api/orders/{orderId}/payments`
Semua yang login (`ADMIN` dan `STAFF`).

Request:

```json
{ "amount": 3000, "method": "TRANSFER", "note": "DP" }
```

| Field | Tipe | Aturan |
|---|---|---|
| `amount` | angka | wajib, lebih dari 0, maksimal 2 angka di belakang koma |
| `method` | string | wajib: `TUNAI`, `TRANSFER`, atau `QRIS` |
| `note` | string | opsional, maksimal 255 karakter |

Respons 200: pesanan setelah pembayaran dicatat. 404 jika pesanan tidak ada.

Ditolak 400 jika:
- nominal melebihi `remainingAmount`
- pesanan sudah lunas
- pesanan berstatus `DIBATALKAN`
- masih ada bukti bayar pelanggan yang `MENUNGGU`, supaya uang yang sama tidak tercatat dua kali

Pembayaran boleh dicatat saat pesanan `BARU`, `DIPRODUKSI`, atau `SELESAI`.

Pesanan `SELESAI` yang masih punya sisa tagihan adalah piutang dan masih bisa dilunasi.

### `PUT /api/orders/{orderId}/payments/{paymentId}/cancel`
**Hanya `ADMIN`.** Membatalkan pembayaran yang salah input. Pembayaran **tidak dihapus**: tetap muncul di `payments` dengan `active: false`, tetapi tidak dihitung di `paidAmount`.

Request:

```json
{ "reason": "salah input nominal" }
```

`reason` wajib, maksimal 255 karakter.

Respons 200: pesanan setelah pembayaran dibatalkan. 404 jika pesanan atau pembayaran tidak ada.

400 jika pembayaran itu sudah dibatalkan.

### Jenis pembayaran (`type`)
`type` dihitung server, tidak dikirim frontend:
- `UANG_MUKA`: pembayaran yang belum membuat tagihan lunas
- `PELUNASAN`: pembayaran yang membuat sisa tagihan menjadi 0
- `null`: pembayaran yang sudah dibatalkan

Jenis dihitung ulang dari urutan pembayaran yang masih berlaku, jadi bisa berubah setelah ada pembayaran yang dibatalkan.

---

## Bukti bayar per pesanan (`/api/orders/{orderId}/payment-proofs`)

Dipakai rincian pesanan di frontend sekarang. Untuk alur akun pelanggan, lihat "Verifikasi bukti bayar". Daftarnya ada di field `proofs` pada pesanan.

### `GET /api/orders/{orderId}/payment-proofs/{proofId}/photo`
Semua yang login. Respons 200: isi foto (`image/jpeg`, `image/png`, atau `image/webp`). Karena butuh header `Authorization`, foto tidak bisa langsung dipasang di `<img src>`. 404 jika bukti tidak ada.

### `PUT /api/orders/{orderId}/payment-proofs/{proofId}/accept`
**Hanya `ADMIN`.** Request: `{ "amount": 15000 }`, yaitu uang yang benar-benar masuk, tidak boleh melebihi sisa tagihan.

Mencatat pembayaran `QRIS` dengan `paidAt` = waktu bukti dikirim, dan menghapus `repaymentCode`.

Respons 200: pesanan lengkap. 400 jika bukti sudah diperiksa.

### `PUT /api/orders/{orderId}/payment-proofs/{proofId}/reject`
**Hanya `ADMIN`.** Request:

```json
{ "reason": "Bukti tidak terbaca", "cancelOrder": false }
```

`reason` wajib, maksimal 255 karakter. `cancelOrder` opsional: `true` membatalkan pesanan (hanya jika belum ada pembayaran dan pesanan belum `SELESAI`), selain itu `repaymentCode` dibuat. Respons 200: pesanan lengkap.

### `POST /api/orders/{orderId}/repayment-code`
Semua yang login, tanpa body. Membuat `repaymentCode` untuk pesanan yang masih punya sisa tagihan, misalnya untuk melunasi uang muka. Kode yang sudah ada dipakai lagi. Respons 200: pesanan lengkap.

400 jika pesanan batal, lunas, atau punya bukti `MENUNGGU`.

---

## Katalog publik (`/api/public`)

Tanpa token. Dipakai halaman awal pelanggan.

### `GET /api/public/products`
Produk **aktif** saja, urut nama. Respons 200:

```json
[{ "id": 1, "name": "Cireng Original", "price": 10000, "unit": "porsi" }]
```

### `GET /api/public/periods`
Periode berstatus **`OPEN`** saja, terbaru dulu. Array kosong berarti pemesanan sedang tutup. Respons 200:

```json
[{ "id": 1, "name": "PO-241", "openDate": "2026-12-28", "closeDate": "2026-12-31" }]
```

---

## Pesanan saya (`/api/me`)

**Hanya `PELANGGAN`** (`ADMIN` dan `STAFF` mendapat 403). Pelanggan diambil dari akun yang login, bukan dari request.

Pesanan atau bukti milik pelanggan lain selalu dijawab **404**.

Bentuk respons pesanan:

```json
{ "order": { "id": 12, "status": "BARU", "...": "sama dengan objek pesanan" }, "proofs": [] }
```

`order` sama dengan respons `GET /api/orders/{id}`. `proofs` berisi objek bukti di bawah, **terbaru dulu** (pakai yang ini, bukan `order.proofs` yang urut dari pertama).

Objek bukti bayar:

```json
{
  "id": 7,
  "orderId": 12,
  "customerName": "Bima Satria",
  "amount": 10000,
  "status": "MENUNGGU",
  "note": "DP",
  "rejectReason": null,
  "createdAt": "2026-12-30T09:00:00",
  "reviewedAt": null,
  "reviewedBy": null
}
```

`status`: `MENUNGGU`, `DITERIMA`, atau `DITOLAK` (alasannya di `rejectReason`).

### `GET /api/me/orders`
Semua pesanan milik pelanggan yang login, terbaru dulu.

### `POST /api/me/orders`

```json
{ "periodId": 1, "note": "ambil sore", "items": [{ "productId": 1, "quantity": 2 }] }
```

`periodId` **opsional**: kalau kosong, dipakai periode `OPEN` terbaru. Aturan `note` dan `items` sama dengan `POST /api/orders`, dan total tetap dihitung server.

Respons 200: pesanan.

400 jika tidak ada periode yang dibuka, periode sudah ditutup, atau produk nonaktif.

### `PUT /api/me/orders/{id}/cancel`
Tanpa body. Hanya bisa saat pesanan `BARU`, tanpa pembayaran, dan tanpa bukti `MENUNGGU`. Selain itu 400.

### `POST /api/me/orders/{id}/proofs`
Unggah bukti bayar, `multipart/form-data`:

| Bagian | Aturan |
|---|---|
| `image` | wajib, JPG, PNG, atau WEBP, maksimal **3 MB**. Jenis dicek dari isi file, bukan namanya |
| `amount` | wajib, lebih dari 0, maksimal 2 angka di belakang koma, tidak melebihi sisa tagihan |
| `note` | opsional, maksimal 255 karakter |

Respons 200: objek bukti berstatus `MENUNGGU`. Belum dihitung sebagai pembayaran sampai diterima petugas.

400 jika masih ada bukti `MENUNGGU`, pesanan sudah lunas, atau pesanan dibatalkan.

**Bayar ulang:** kalau bukti ditolak, unggah lagi lewat endpoint yang sama. Tidak perlu kode.

### `GET /api/me/proofs/{id}/image`
Isi foto bukti milik sendiri. Butuh header `Authorization`, jadi ambil sebagai blob, bukan langsung di `<img src>`.

---

## Verifikasi bukti bayar (`/api/proofs`)

`ADMIN` dan `STAFF`. Berisi semua bukti, baik dari akun pelanggan maupun dari pemesanan tanpa login.

### `GET /api/proofs`
Terbaru dulu. Query opsional `status`: `MENUNGGU`, `DITERIMA`, atau `DITOLAK`. Respons 200: array objek bukti.

### `GET /api/proofs/{id}/image`
Isi foto. 404 jika bukti atau fotonya tidak ada.

### `PUT /api/proofs/{id}/accept`
**Hanya `ADMIN`.**

Tanpa body. Mencatat pembayaran `QRIS` sebesar `amount` pada bukti, dengan aturan yang sama seperti `POST /api/orders/{orderId}/payments`.

Respons 200: objek bukti berstatus `DITERIMA`.

400 jika bukti sudah diperiksa atau nominalnya melebihi sisa tagihan. Kalau uang yang masuk berbeda dari nominal bukti, tolak dan minta pelanggan mengunggah nominal yang benar.

### `PUT /api/proofs/{id}/reject`
**Hanya `ADMIN`.**

```json
{ "reason": "Foto buram" }
```

`reason` wajib, maksimal 255 karakter. Respons 200: objek bukti berstatus `DITOLAK`. Pesanan tidak ikut dibatalkan.

---

## Pemesanan tanpa login (`/api/public`)

Tanpa token. Alur lama yang masih dipakai frontend sampai halaman akun pelanggan (Fase 3) selesai.

### `GET /api/public/order-form`

```json
{
  "open": true,
  "period": { "id": 1, "name": "PO-241", "openDate": "2026-12-28", "closeDate": "2026-12-31" },
  "products": [{ "id": 1, "name": "Cireng Original", "price": 10000, "unit": "porsi" }]
}
```

`open` bernilai `true` jika ada periode `OPEN` yang sedang berjalan hari ini. Berbeda dari input pesanan oleh Admin, halaman ini **tertutup otomatis** di luar `openDate` sampai `closeDate`. Jika `false`, `products` kosong dan `period` berisi periode berikutnya yang sudah dijadwalkan, atau `null`.

### `POST /api/public/orders`
`multipart/form-data` dengan dua bagian: `photo` (JPG, PNG, atau WebP, maksimal 5 MB) dan `data` (`Content-Type: application/json`):

```json
{
  "periodId": 1,
  "name": "Bima Satria",
  "contact": "0855-5555-0104",
  "downPayment": true,
  "items": [{ "productId": 1, "quantity": 2 }]
}
```

- `downPayment` wajib. `true` = uang muka 50% (dibulatkan ke atas ke rupiah penuh), `false` = lunas.
- Pelanggan dicari dari nomor kontak (`0812`, `+62 812` dianggap sama), dan dibuat kalau belum ada. Nama pelanggan lama tidak diubah. Kalau nama yang diisi berbeda, `note` pesanan berisi "Dipesan atas nama ...".

Respons 200: `{ "orderId": 12, "totalAmount": 20000, "proofAmount": 10000 }`.

400 jika periode tidak sedang dibuka, pelanggan nonaktif, atau data dan foto tidak valid.

### `POST /api/public/repayments/lookup`
Request: `{ "code": "BU-0012-724M94", "contact": "0855-5555-0104" }`. Respons 200:

```json
{
  "orderId": 12,
  "customerName": "Bima Satria",
  "items": [{ "productName": "Cireng Original", "quantity": 2 }],
  "totalAmount": 20000,
  "remainingAmount": 20000,
  "rejectReason": "Bukti tidak terbaca"
}
```

400 jika kode dan kontak tidak cocok, pesanan batal atau lunas, atau bukti baru sedang diperiksa.

### `POST /api/public/repayments/proof`
`multipart/form-data`: `photo`, dan `data` yang isinya sama dengan `lookup`. Nominal bukti = sisa tagihan.

Respons 200 tanpa isi.

---

## Rekap produksi (`/api/production`)

### `GET /api/production`
Semua yang login. Kebutuhan produksi per produk, dijumlahkan dari item pesanan.

Query (opsional):
- `periodId` : hanya pesanan di periode itu. Jika tidak dikirim, semua periode digabung

Respons 200:

```json
{
  "periodId": 1,
  "periodName": "PO Minggu 4 Des",
  "orderCount": 2,
  "items": [
    {
      "productId": 1,
      "productName": "Cireng Ayam",
      "unit": "potong",
      "totalQuantity": 8,
      "waitingQuantity": 3,
      "inProductionQuantity": 5,
      "doneQuantity": 0
    }
  ]
}
```

| Field | Arti |
|---|---|
| `orderCount` | Jumlah pesanan yang direkap (tidak termasuk `DIBATALKAN`) |
| `waitingQuantity` | Jumlah dari pesanan berstatus `BARU` (belum dikerjakan) |
| `inProductionQuantity` | Jumlah dari pesanan berstatus `DIPRODUKSI` |
| `doneQuantity` | Jumlah dari pesanan berstatus `SELESAI` |
| `totalQuantity` | Ketiganya dijumlahkan |

Aturan:
- Pesanan `DIBATALKAN` tidak ikut dihitung.
- Rekap per produk **apa adanya, tanpa konversi satuan**. Produk berstatuan `porsi` dan `potong` tampil sebagai baris terpisah.
- Urut nama produk. Jika `periodId` tidak dikirim, `periodId` dan `periodName` di respons bernilai `null`.
- 404 jika `periodId` tidak ada, 400 jika bukan angka.

---

## Peran pengguna

Peran dibaca dari token saat login (`role`: `ADMIN`, `STAFF`, atau `PELANGGAN`).

`PELANGGAN` hanya bisa membuka `/api/me/**`, `/api/auth/me`, dan endpoint publik. Endpoint lain menjawab 403.

"Semua yang login" di dokumen ini berarti `ADMIN` dan `STAFF`.

| Aksi | `ADMIN` | `STAFF` |
|---|---|---|
| Semua `GET` (lihat data, riwayat stok, rekap produksi, stok menipis) | ya | ya |
| Buat dan ubah pesanan, ganti status pesanan | ya | ya |
| Catat pembayaran | ya | ya |
| Catat mutasi stok dan penyesuaian stok | ya | ya |
| `POST` dan `PUT` produk (termasuk harga) | ya | **tidak** (403) |
| `POST` dan `PUT` bahan baku | ya | **tidak** (403) |
| `POST` dan `PUT` pelanggan | ya | **tidak** (403) |
| `POST` dan `PUT` periode PO | ya | **tidak** (403) |
| Batalkan pembayaran | ya | **tidak** (403) |
| Lihat foto bukti, buat kode bayar ulang | ya | ya |
| Terima atau tolak bukti bayar lewat `/api/proofs` | ya | **tidak** (403) |
| Terima atau tolak bukti bayar lewat `/api/orders/.../payment-proofs` | ya | **tidak** (403) |

Catatan:
- `STAFF` tidak bisa menambah pelanggan baru. Saat menginput pesanan, `STAFF` hanya bisa memilih pelanggan yang sudah ada.
- Izin dicek **sebelum** validasi dan pencarian data, jadi `STAFF` selalu mendapat 403 untuk aksi di atas.
- Peran diambil dari token, bukan dicek ulang ke database tiap permintaan. Kalau peran sebuah akun berubah, token lama tetap berlaku sampai kedaluwarsa.
- Menyembunyikan tombol di tampilan hanya kenyamanan. Pengaman yang sebenarnya adalah backend ini.

Endpoint khusus pengujian peran (bukan untuk dipakai di tampilan):
- `GET /api/admin/test` : hanya `ADMIN`
- `GET /api/staff/test` : `ADMIN` dan `STAFF`

---

## Di luar cakupan versi ini

- Keuangan dasar dan laba-rugi (INO-02): dipotong dari versi ini. Tidak ada endpoint keuangan.
- Konversi satuan `porsi` ke `potong` pada rekap produksi.