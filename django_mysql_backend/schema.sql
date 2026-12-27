-- KoraMart MySQL Schema (corresponds directly to Django models.py)
CREATE DATABASE IF NOT EXISTS koramart_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE koramart_db;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  price INT NOT NULL,
  compare_at_price INT NULL,
  stock INT NOT NULL DEFAULT 0,
  unit VARCHAR(60) NOT NULL DEFAULT '1 unit',
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  cuisine VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  address VARCHAR(240) NOT NULL,
  delivery_time VARCHAR(60) NOT NULL DEFAULT '25-35 min',
  opening_hours VARCHAR(80) NOT NULL DEFAULT '11:00 AM - 10:30 PM',
  rating VARCHAR(10) NOT NULL DEFAULT '4.6',
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  price INT NOT NULL,
  dietary ENUM('veg', 'non-veg', 'vegan') NOT NULL DEFAULT 'veg',
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_menu_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_email VARCHAR(160) NOT NULL DEFAULT '',
  shipping_address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  postal_code VARCHAR(16) NOT NULL,
  notes TEXT NOT NULL,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'COD',
  status ENUM('Pending','Confirmed','Preparing','Out for Delivery','Delivered','Cancelled') NOT NULL DEFAULT 'Pending',
  subtotal INT NOT NULL,
  delivery_fee INT NOT NULL DEFAULT 0,
  total_amount INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  item_type ENUM('product','menu') NOT NULL,
  item_id INT NOT NULL,
  restaurant_name VARCHAR(140) NOT NULL DEFAULT '',
  name VARCHAR(140) NOT NULL,
  unit_price INT NOT NULL,
  quantity INT NOT NULL,
  line_total INT NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);
