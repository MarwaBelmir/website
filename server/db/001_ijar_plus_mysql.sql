-- IJAR+ Database Schema & Initial Seed Data (MySQL 8.0+ / MariaDB Compatible)
-- Wilaya of Bechar (08), Algeria

CREATE DATABASE IF NOT EXISTS ijar_plus_bechar
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ijar_plus_bechar;

-- 1. Users Table (Admin, Property Owner, Tenant)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(150) NOT NULL,
  role ENUM('admin', 'owner', 'tenant') NOT NULL DEFAULT 'tenant',
  phone VARCHAR(40) NULL,
  avatar_url VARCHAR(500) NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Properties Table (Wilaya Bechar Rental Listings)
CREATE TABLE IF NOT EXISTS properties (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  wilaya VARCHAR(80) NOT NULL DEFAULT 'بشار',
  daira VARCHAR(80) NOT NULL,
  neighborhood VARCHAR(150) NOT NULL,
  location_url VARCHAR(500) NULL,
  price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  area DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  bedrooms INT NOT NULL DEFAULT 1,
  bathrooms INT NOT NULL DEFAULT 1,
  type VARCHAR(60) NOT NULL,
  `condition` VARCHAR(40) NOT NULL DEFAULT 'جيدة',
  furnished VARCHAR(10) NOT NULL DEFAULT 'لا',
  description TEXT NULL,
  phone VARCHAR(40) NULL,
  images JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  owner_id INT NOT NULL,
  is_favorite TINYINT(1) NOT NULL DEFAULT 0,
  is_promoted TINYINT(1) NOT NULL DEFAULT 0,
  promoted_until DATETIME NULL,
  views_count INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_properties_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  property_id VARCHAR(64) NOT NULL,
  property_title VARCHAR(255) NULL,
  tenant_id INT NOT NULL,
  tenant_name VARCHAR(150) NULL,
  owner_id INT NOT NULL,
  start_date DATETIME NOT NULL,
  months INT NOT NULL DEFAULT 1,
  total_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  notes TEXT NULL,
  status ENUM('pending', 'approved', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookings_tenant FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Direct Messages Table
CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  property_id VARCHAR(64) NULL,
  property_title VARCHAR(255) NULL,
  sender_id INT NOT NULL,
  sender_name VARCHAR(150) NOT NULL,
  receiver_id INT NOT NULL,
  receiver_name VARCHAR(150) NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Role Accounts (SHA-256 hashed passwords)
INSERT INTO users (id, email, password, name, role, phone, is_verified) VALUES
(1, 'admin@ijarplus.dz', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'مدير المنصة - بشار', 'admin', '0660 00 00 01', 1),
(2, 'owner@ijarplus.dz', '43a040042c72654c8f11f377e5b64c676084e18b5df093b46489a3998d687b6f', 'محمد بن علي (مؤجر)', 'owner', '0672 51 83 97', 1),
(3, 'tenant@ijarplus.dz', '7a37b85c8918eac19a9089c0fa5a2ab4dce3f90528dcdeec108b23ddf3607b99', 'يوسف منصوري (مستأجر)', 'tenant', '0674 27 58 21', 0);

-- Seed 19 Bechar Properties (5 Ouedkniss + 14 District Dataset Entries)
INSERT INTO properties (id, title, wilaya, daira, neighborhood, price, area, bedrooms, bathrooms, type, `condition`, furnished, phone, owner_id, is_promoted) VALUES
('ok_d58691523', 'كراء فيلا طابق أرضي مكتملة بحي البدر', 'بشار', 'بشار', 'حي البدر', 30000, 177, 3, 1, 'فيلا', 'جيدة', 'لا', '0672 51 83 97', 2, 1),
('ok_d41797936', 'كراء شقة عصرية مجهزة F3 في بشار', 'بشار', 'بشار', 'وسط المدينة', 60000, 100, 3, 1, 'شقة', 'جيدة', 'نعم', '0675 38 13 78', 2, 1),
('ok_d50332948', 'كراء شقة F2 مفروشة بحي الفتح (صبان)', 'بشار', 'بشار', 'حي الفتح (صبان)', 0, 0, 2, 1, 'شقة', 'جيدة', 'نعم', '0674 27 58 21', 2, 0),
('ok_d32423729', 'كراء شقة F3 في واكدة بشار', 'بشار', 'بشار', 'واكدة', 0, 0, 3, 1, 'شقة', 'متوسطة', 'لا', '0660 91 16 15', 2, 0),
('ok_d58445694', 'كراء شقة F3 بوسط مدينة تاغيت', 'بشار', 'تاغيت', 'وسط تاغيت', 0, 0, 3, 1, 'شقة', 'جيدة', 'لا', '0674 77 65 80', 2, 0),
('ds_01', 'كراء منزل F5 في وسط المدينة', 'بشار', 'بشار', 'وسط المدينة', 40000, 145, 5, 1, 'منزل', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_02', 'كراء محل تجاري في دبدابة', 'بشار', 'بشار', 'دبدابة', 64000, 25, 1, 1, 'محل تجاري', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_03', 'كراء شقة F3 في حي 220 مسكن', 'بشار', 'بشار', 'حي 220 مسكن', 28000, 85, 3, 1, 'شقة', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_04', 'كراء منزل F5 في حي الارصاد الجوية', 'بشار', 'بشار', 'حي الارصاد الجوية', 40000, 100, 5, 1, 'منزل', 'جيدة', 'نعم', '0672 51 83 97', 2, 0),
('ds_05', 'كراء مكتب في حي البدر', 'بشار', 'بشار', 'حي البدر', 48000, 35, 3, 1, 'مكتب', 'متوسطة', 'لا', '0672 51 83 97', 2, 0),
('ds_06', 'كراء محل تجاري في المنطقة الزرقاء', 'بشار', 'بشار', 'المنطقة الزرقاء', 70000, 45, 1, 1, 'محل تجاري', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_07', 'كراء شقة F2 في حي السلام', 'بشار', 'بشار', 'حي السلام', 20000, 95, 2, 1, 'شقة', 'متوسطة', 'لا', '0672 51 83 97', 2, 0),
('ds_08', 'كراء شقة F2 في حي الانارة', 'بشار', 'بشار', 'حي الانارة', 20000, 80, 2, 1, 'شقة', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_09', 'كراء منزل F4 في بشار الجديد', 'بشار', 'بشار', 'بشار الجديد', 28000, 45, 4, 1, 'منزل', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_10', 'كراء محل تجاري في حي 1500 مسكن', 'بشار', 'بشار', 'حي 1500 مسكن', 35000, 35, 1, 1, 'محل تجاري', 'متوسطة', 'لا', '0672 51 83 97', 2, 0),
('ds_11', 'كراء مكتب في الحي الجامعي', 'بشار', 'بشار', 'الحي الجامعي', 35000, 30, 1, 1, 'مكتب', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_12', 'كراء منزل F5 في حي النور', 'بشار', 'بشار', 'حي النور', 30000, 130, 5, 1, 'منزل', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_13', 'كراء شقة F2 في حي 400 مسكن', 'بشار', 'بشار', 'حي 400 مسكن', 25000, 85, 2, 1, 'شقة', 'جيدة', 'لا', '0672 51 83 97', 2, 0),
('ds_14', 'كراء محل تجاري في واكدة', 'بشار', 'بشار', 'واكدة', 35000, 80, 1, 1, 'محل تجاري', 'جيدة', 'لا', '0672 51 83 97', 2, 0);
