# API BatchBite

Dokumen kontrak endpoint untuk tim frontend. Diperbarui setiap ada endpoint baru.

- **Base URL:** `http://localhost:8080`
- **Format:** JSON (`Content-Type: application/json`)
- **Terakhir diperbarui:** sampai T06 (login, produk, bahan baku, pelanggan)

## Aturan umum

### Autentikasi
Semua endpoint **kecuali** `/api/ping` dan `/api/auth/login` memerlukan token.
Kirim di header:

```
Authorization: Bearer <token>
```

Token didapat dari login. Token tanpa header, salah, atau kedaluwarsa menghasilkan **401**.

### Kode status

| Kode | Arti |
|---|---|
| 200 | Berhasil (termasuk saat membuat data baru) |
| 400 | Data tidak valid. Body berisi field `message` |
| 401 | Belum login, token salah, atau token kedaluwarsa |
| 403 | Login, tapi peran tidak diizinkan |
| 404 | Data dengan `id` itu tidak ditemukan (pada `PUT`) |

### Bentuk error validasi (400)

Body berisi pesan per field, ditambah `message` yang berisi pesan pertama. Tampilkan `message` ke pengguna.

```json
{
  "price": "Harga tidak boleh negatif",
  "message": "Harga tidak boleh negatif"
}
```

Error format JSON yang rusak: `{ "message": "Format data tidak valid" }`.

### Penonaktifan, bukan penghapusan
Tidak ada endpoint `DELETE`. Data dinonaktifkan dengan mengirim `active: false` lewat `PUT`.

### Aturan `PUT`
Kirim **objek lengkap**. Field `active` yang tidak dikirim dianggap `true`, sehingga data nonaktif
bisa aktif lagi tanpa sengaja. Field `id` dan `createdAt` diabaikan saat `PUT`.

---

## Cek koneksi

### `GET /api/ping`
Tanpa token. Respons: teks `ok`.

---

## Autentikasi

### `POST /api/auth/login`
Tanpa token.

Request:
```json
{ "username": "admin", "password": "passwordmu" }
```
Validasi: username 3-50 karakter, password 8-72 karakter.

Respons 200:
```json
{ "token": "eyJhbGciOi...", "username": "admin", "role": "ADMIN" }
```
`role` bernilai `ADMIN` atau `STAFF`.

Respons 401 (username atau password salah, atau akun nonaktif):
```json
{ "message": "Username atau password salah" }
```

Simpan `token` dan kirim di header `Authorization` untuk semua permintaan berikutnya.

### `GET /api/auth/me`
Perlu token. Respons 200:
```json
{ "username": "admin" }
```
Dipakai untuk mengecek token masih valid.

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
| `name` | string | wajib |
| `price` | angka | wajib, tidak boleh negatif |
| `unit` | string | wajib, bawaan `potong` |
| `active` | boolean | bawaan `true` |

### `GET /api/products`
Query (opsional):
- `q` : cari sebagian nama (tidak membedakan huruf besar kecil)
- `includeInactive` : `true` untuk ikut menampilkan yang nonaktif (bawaan `false`)

Respons 200: array produk.

### `POST /api/products`
Body: objek produk tanpa `id`. Respons 200: produk yang tersimpan (dengan `id`).

### `PUT /api/products/{id}`
Body: objek produk lengkap. Field yang diubah: `name`, `price`, `unit`, `active`.
Respons 200: produk setelah diubah. 404 jika `id` tidak ada.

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
| `name` | string | wajib |
| `unit` | string | wajib (kg, liter, pcs, dan sebagainya) |
| `minStock` | angka | wajib, tidak boleh negatif. Batas stok menipis |
| `stockBalance` | angka | **hanya baca**. Saldo stok, lihat catatan di bawah |
| `active` | boolean | bawaan `true` |

> **`stockBalance` tidak bisa diubah lewat API ini.** Saat `POST` selalu dimulai dari 0, dan
> `PUT` tidak mengubahnya. Saldo stok akan berubah lewat endpoint mutasi stok (belum ada,
> menyusul di T09 dan T12) supaya setiap perubahan tercatat riwayatnya.

### `GET /api/ingredients`
Query dan respons sama seperti produk (`q`, `includeInactive`).

### `POST /api/ingredients`
Body: objek bahan baku tanpa `id`. Respons 200: bahan baku yang tersimpan.

### `PUT /api/ingredients/{id}`
Field yang diubah: `name`, `unit`, `minStock`, `active`. Respons 200, atau 404.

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
| `name` | string | wajib |
| `contact` | string | **opsional** |
| `active` | boolean | bawaan `true` |

### `GET /api/customers`
Query dan respons sama seperti produk (`q`, `includeInactive`).

### `POST /api/customers`
Body: objek pelanggan tanpa `id`. Respons 200: pelanggan yang tersimpan.

### `PUT /api/customers/{id}`
Field yang diubah: `name`, `contact`, `active`. Respons 200, atau 404.

---

## Peran pengguna

| Peran | Keterangan |
|---|---|
| `ADMIN` | Akses penuh |
| `STAFF` | Akses terbatas |

Saat ini semua endpoint data (produk, bahan baku, pelanggan) bisa diakses oleh **semua
pengguna yang sudah login**. Pembatasan per peran akan ditambahkan di T10, dan dokumen ini
diperbarui saat itu.

Endpoint khusus pengujian peran (bukan untuk dipakai di tampilan):
- `GET /api/admin/test` : hanya `ADMIN`
- `GET /api/staff/test` : `ADMIN` dan `STAFF`

---

## Belum tersedia (menyusul)

- Periode PO dan sales order (T07)
- Pembayaran dan piutang (T08)
- Rekap produksi, mutasi stok, stok menipis (T09, T12)
- Riwayat penjualan, keuangan dasar (T12, T13)
