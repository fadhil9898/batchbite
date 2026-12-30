-- Data contoh BatchBite. Semua nama dan kontak pelanggan di sini fiktif.
-- Jalankan SATU KALI pada database baru, setelah backend pernah dijalankan
-- (backend yang membuat tabel dan akun admin, staf, dan pelanggan contoh).
--   mysql -u root -p batchbite < database/data-contoh.sql
-- Kalau data sudah ada, MySQL menolak dengan "Duplicate entry" dan tidak ada data yang berubah.

SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO `products` (`id`, `active`, `created_at`, `name`, `price`, `unit`) VALUES (1,0x01,'2026-12-31 05:44:37.940426','Cireng Original',10000.00,'porsi');
INSERT INTO `products` (`id`, `active`, `created_at`, `name`, `price`, `unit`) VALUES (2,0x01,'2026-12-31 05:44:37.992163','Cireng Ayam Pedas',12000.00,'porsi');
INSERT INTO `products` (`id`, `active`, `created_at`, `name`, `price`, `unit`) VALUES (3,0x01,'2026-12-31 05:44:38.011881','Cireng Keju',13000.00,'porsi');
INSERT INTO `products` (`id`, `active`, `created_at`, `name`, `price`, `unit`) VALUES (4,0x01,'2026-12-31 05:44:38.047089','Cireng Sosis',12000.00,'porsi');
INSERT INTO `ingredients` (`id`, `active`, `created_at`, `min_stock`, `name`, `stock_balance`, `unit`) VALUES (1,0x01,'2026-12-31 05:44:38.069157',5.00,'Tepung tapioka',17.00,'kg');
INSERT INTO `ingredients` (`id`, `active`, `created_at`, `min_stock`, `name`, `stock_balance`, `unit`) VALUES (2,0x01,'2026-12-31 05:44:38.178053',3.00,'Daging ayam',2.00,'kg');
INSERT INTO `ingredients` (`id`, `active`, `created_at`, `min_stock`, `name`, `stock_balance`, `unit`) VALUES (3,0x01,'2026-12-31 05:44:38.223879',1.00,'Keju',2.50,'kg');
INSERT INTO `ingredients` (`id`, `active`, `created_at`, `min_stock`, `name`, `stock_balance`, `unit`) VALUES (4,0x01,'2026-12-31 05:44:38.271901',4.00,'Minyak goreng',7.00,'liter');
INSERT INTO `customers` (`id`, `active`, `contact`, `created_at`, `name`) VALUES (2,0x01,'0812-0000-0101','2026-12-31 05:44:38.314689','Rina Marlina (contoh)');
INSERT INTO `customers` (`id`, `active`, `contact`, `created_at`, `name`) VALUES (3,0x01,'0812-0000-0102','2026-12-31 05:44:38.355007','Dodi Pratama (contoh)');
INSERT INTO `customers` (`id`, `active`, `contact`, `created_at`, `name`) VALUES (4,0x01,'0812-0000-0103','2026-12-31 05:44:38.370278','Sinta Lestari (contoh)');
INSERT INTO `po_periods` (`id`, `close_date`, `created_at`, `name`, `open_date`, `status`) VALUES (1,'2026-12-20','2026-12-31 05:44:38.397882','PO Minggu 3 Desember','2026-12-14','CLOSED');
INSERT INTO `po_periods` (`id`, `close_date`, `created_at`, `name`, `open_date`, `status`) VALUES (2,'2027-01-04','2026-12-31 05:44:38.411586','PO Akhir Tahun','2026-12-28','OPEN');
INSERT INTO `orders` (`id`, `created_at`, `note`, `repayment_code`, `status`, `total_amount`, `updated_at`, `customer_id`, `po_period_id`) VALUES (1,'2026-12-31 05:44:38.456888',NULL,NULL,'SELESAI',56000.00,'2026-12-31 05:44:38.607878',2,1);
INSERT INTO `orders` (`id`, `created_at`, `note`, `repayment_code`, `status`, `total_amount`, `updated_at`, `customer_id`, `po_period_id`) VALUES (2,'2026-12-31 05:44:38.627154',NULL,NULL,'SELESAI',60000.00,'2026-12-31 05:44:38.690601',3,1);
INSERT INTO `orders` (`id`, `created_at`, `note`, `repayment_code`, `status`, `total_amount`, `updated_at`, `customer_id`, `po_period_id`) VALUES (3,'2026-12-31 05:44:38.728281',NULL,NULL,'DIPRODUKSI',64000.00,'2026-12-31 05:44:38.780310',4,2);
INSERT INTO `orders` (`id`, `created_at`, `note`, `repayment_code`, `status`, `total_amount`, `updated_at`, `customer_id`, `po_period_id`) VALUES (4,'2026-12-31 05:44:38.800275',NULL,NULL,'BARU',39000.00,'2026-12-31 05:44:38.800290',2,2);
INSERT INTO `order_items` (`id`, `created_at`, `quantity`, `unit_price`, `order_id`, `product_id`) VALUES (1,'2026-12-31 05:44:38.472338',3,10000.00,1,1);
INSERT INTO `order_items` (`id`, `created_at`, `quantity`, `unit_price`, `order_id`, `product_id`) VALUES (2,'2026-12-31 05:44:38.474137',2,13000.00,1,3);
INSERT INTO `order_items` (`id`, `created_at`, `quantity`, `unit_price`, `order_id`, `product_id`) VALUES (3,'2026-12-31 05:44:38.632109',5,12000.00,2,2);
INSERT INTO `order_items` (`id`, `created_at`, `quantity`, `unit_price`, `order_id`, `product_id`) VALUES (4,'2026-12-31 05:44:38.733772',4,10000.00,3,1);
INSERT INTO `order_items` (`id`, `created_at`, `quantity`, `unit_price`, `order_id`, `product_id`) VALUES (5,'2026-12-31 05:44:38.735397',2,12000.00,3,4);
INSERT INTO `order_items` (`id`, `created_at`, `quantity`, `unit_price`, `order_id`, `product_id`) VALUES (6,'2026-12-31 05:44:38.805417',3,13000.00,4,3);
INSERT INTO `payments` (`id`, `active`, `amount`, `method`, `note`, `paid_at`, `void_reason`, `voided_at`, `order_id`) VALUES (1,0x01,56000.00,'TRANSFER','Lunas','2026-12-31 05:44:38.545481',NULL,NULL,1);
INSERT INTO `payments` (`id`, `active`, `amount`, `method`, `note`, `paid_at`, `void_reason`, `voided_at`, `order_id`) VALUES (2,0x01,30000.00,'TUNAI','Uang muka','2026-12-31 05:44:38.648062',NULL,NULL,2);
INSERT INTO `payments` (`id`, `active`, `amount`, `method`, `note`, `paid_at`, `void_reason`, `voided_at`, `order_id`) VALUES (3,0x01,32000.00,'QRIS','Uang muka','2026-12-31 05:44:38.754899',NULL,NULL,3);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (1,25.00,'2026-12-31 05:44:38.135545','MASUK','Pembelian bahan',25.00,1);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (2,17.00,'2026-12-31 05:44:38.164813','KELUAR','Dipakai produksi',8.00,1);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (3,6.00,'2026-12-31 05:44:38.194285','MASUK','Pembelian bahan',6.00,2);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (4,2.00,'2026-12-31 05:44:38.211093','KELUAR','Dipakai produksi',4.00,2);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (5,4.00,'2026-12-31 05:44:38.239937','MASUK','Pembelian bahan',4.00,3);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (6,2.50,'2026-12-31 05:44:38.260307','KELUAR','Dipakai produksi',1.50,3);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (7,12.00,'2026-12-31 05:44:38.285998','MASUK','Pembelian bahan',12.00,4);
INSERT INTO `stock_movements` (`id`, `balance_after`, `created_at`, `movement_type`, `note`, `quantity`, `ingredient_id`) VALUES (8,7.00,'2026-12-31 05:44:38.300590','KELUAR','Dipakai produksi',5.00,4);

COMMIT;
