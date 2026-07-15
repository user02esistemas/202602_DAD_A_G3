

create database perunec_db;

CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);



INSERT INTO roles(name)
VALUES ('ADMINISTRADOR');



INSERT INTO roles(name)
VALUES ('REPARTIDOR');


CREATE TABLE users (

    id BIGSERIAL PRIMARY KEY,

    first_name VARCHAR(100) NOT NULL,

    last_name VARCHAR(100) NOT NULL,

    email VARCHAR(150) NOT NULL UNIQUE,

    password_hash VARCHAR(255) NOT NULL,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    role_id BIGINT NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)

);


CREATE TABLE suppliers (

    id BIGSERIAL PRIMARY KEY,

    business_name VARCHAR(200) NOT NULL,

    tax_id VARCHAR(20),

    contact_name VARCHAR(150),

    phone VARCHAR(50),

    email VARCHAR(150),

    address TEXT,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);



CREATE TABLE categories (

    id BIGSERIAL PRIMARY KEY,

    name VARCHAR(100) NOT NULL UNIQUE,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);



CREATE TABLE brands (

    id BIGSERIAL PRIMARY KEY,

    name VARCHAR(100) NOT NULL UNIQUE,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);



CREATE TABLE products (

    id BIGSERIAL PRIMARY KEY,

    supplier_id BIGINT,

    category_id BIGINT NOT NULL,

    brand_id BIGINT NOT NULL,

    name VARCHAR(150) NOT NULL,

    description TEXT,

    sku VARCHAR(50) NOT NULL UNIQUE,

    cost_price NUMERIC(10,2) NOT NULL,

    sale_price NUMERIC(10,2) NOT NULL,

    stock INTEGER NOT NULL DEFAULT 0,

    minimum_stock INTEGER NOT NULL DEFAULT 0,

    active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_products_supplier
        FOREIGN KEY (supplier_id)
        REFERENCES suppliers(id),

    CONSTRAINT fk_products_category
        FOREIGN KEY (category_id)
        REFERENCES categories(id),

    CONSTRAINT fk_products_brand
        FOREIGN KEY (brand_id)
        REFERENCES brands(id),

    CONSTRAINT chk_products_cost_price_positive
        CHECK (cost_price > 0),

    CONSTRAINT chk_products_sale_price_positive
        CHECK (sale_price > 0),

    CONSTRAINT chk_products_stock_non_negative
        CHECK (stock >= 0),

    CONSTRAINT chk_products_minimum_stock_non_negative
        CHECK (minimum_stock >= 0)

);


CREATE TABLE product_images (

    id BIGSERIAL PRIMARY KEY,

    product_id BIGINT NOT NULL,

    image_url VARCHAR(500) NOT NULL,

    is_primary BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_product_images_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE

);



CREATE TABLE sales (

    id BIGSERIAL PRIMARY KEY,

    total_amount NUMERIC(10,2) NOT NULL,

    payment_method VARCHAR(100) NOT NULL,

    sale_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP

);

CREATE TABLE sale_items (

    id BIGSERIAL PRIMARY KEY,

    sale_id BIGINT NOT NULL,

    product_id BIGINT NOT NULL,

    product_name VARCHAR(150) NOT NULL,

    quantity INTEGER NOT NULL,

    unit_price NUMERIC(10,2) NOT NULL,

    amount NUMERIC(10,2) NOT NULL,

    CONSTRAINT fk_sale_items_sale
        FOREIGN KEY (sale_id)
        REFERENCES sales(id),

    CONSTRAINT fk_sale_items_product
        FOREIGN KEY (product_id)
        REFERENCES products(id),

    CONSTRAINT chk_sale_items_quantity_positive
        CHECK (quantity > 0),

    CONSTRAINT chk_sale_items_unit_price_positive
        CHECK (unit_price > 0),

    CONSTRAINT chk_sale_items_amount_positive
        CHECK (amount > 0)

);



INSERT INTO roles(name)
SELECT 'CLIENTE'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'CLIENTE');

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS phone VARCHAR(20),
    ADD COLUMN IF NOT EXISTS dni VARCHAR(8);

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_dni
    ON users(dni)
    WHERE dni IS NOT NULL;

ALTER TABLE sales
    ADD COLUMN IF NOT EXISTS user_id BIGINT,
    ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL DEFAULT 'RECIBIDO',
    ADD COLUMN IF NOT EXISTS shipping_city VARCHAR(100),
    ADD COLUMN IF NOT EXISTS shipping_address VARCHAR(200),
    ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS estimated_delivery TIMESTAMP;

ALTER TABLE sales
    ADD CONSTRAINT fk_sales_user
    FOREIGN KEY (user_id)
    REFERENCES users(id);

CREATE TABLE carts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE cart_items (
    id BIGSERIAL PRIMARY KEY,
    cart_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INTEGER NOT NULL,
    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT ux_cart_items_product UNIQUE (cart_id, product_id),
    CONSTRAINT chk_cart_items_quantity_positive CHECK (quantity > 0)
);

CREATE TABLE shipment_events (
    id BIGSERIAL PRIMARY KEY,
    sale_id BIGINT NOT NULL,
    status VARCHAR(80) NOT NULL,
    message VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_shipment_events_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
);


INSERT INTO users(first_name, last_name, email, password_hash, role_id, active, phone, dni)
VALUES (
  'Admin',
  'Store',
  'admin@store.com',
  '$2a$10$Ddbv8W.pI5DLGh/UgNtahOKsXrwHNKcAiuRWbzYlzj/JzDKUN4G0S',
  1,
  true,
  '999888777',
  '00000000'
);



ALTER TABLE products ADD COLUMN discount_percent INT DEFAULT 0;
ALTER TABLE products ADD COLUMN free_shipping BOOLEAN DEFAULT FALSE;



CREATE TABLE carousel_slides (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255),
    subtitle VARCHAR(255),
    link VARCHAR(255),
    image_url VARCHAR(255) NOT NULL,
    order_index INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);



CREATE TABLE category_brands (
    category_id INT NOT NULL,
    brand_id INT NOT NULL,
    PRIMARY KEY (category_id, brand_id),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
);



CREATE TABLE supplier_categories (
    supplier_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    PRIMARY KEY (supplier_id, category_id),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);



ALTER TABLE categories ADD COLUMN image_url VARCHAR(255);



INSERT INTO users(first_name, last_name, email, password_hash, role_id, active, phone, dni)
VALUES (
  'Personal',
  'Store',
  'personal@store.com',
  '$2a$10$Ddbv8W.pI5DLGh/UgNtahOKsXrwHNKcAiuRWbzYlzj/JzDKUN4G0S',
  2,
  true,
  '999888778',
  '00000001'
);

INSERT INTO users(first_name, last_name, email, password_hash, role_id, active, phone, dni)
VALUES (
  'Repartidor',
  'Store',
  'repartidor@store.com',
  '$2a$10$Ddbv8W.pI5DLGh/UgNtahOKsXrwHNKcAiuRWbzYlzj/JzDKUN4G0S',
  3,
  true,
  '999888779',
  '00000002'
);



CREATE TABLE envios (
    id BIGSERIAL PRIMARY KEY,
    sale_id BIGINT NOT NULL UNIQUE,
    repartidor_id BIGINT,
    destino VARCHAR(255) NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'pendiente', -- 'pendiente', 'en_camino', 'entregado', 'cancelado'
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_envios_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    CONSTRAINT fk_envios_repartidor FOREIGN KEY (repartidor_id) REFERENCES users(id) ON DELETE SET NULL
);



-- Eliminar rol PERSONAL y agregar CAJERO y ALMACENERO
DELETE FROM users WHERE role_id = (SELECT id FROM roles WHERE name = 'PERSONAL');
DELETE FROM roles WHERE name = 'PERSONAL';

INSERT INTO roles (name) VALUES ('CAJERO');
INSERT INTO roles (name) VALUES ('ALMACENERO');



ALTER TABLE sales
    ADD COLUMN IF NOT EXISTS client_document_type VARCHAR(10),
    ADD COLUMN IF NOT EXISTS client_document VARCHAR(20),
    ADD COLUMN IF NOT EXISTS client_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS client_email VARCHAR(150),
    ADD COLUMN IF NOT EXISTS document_type VARCHAR(20) DEFAULT 'BOLETA';



ALTER TABLE sales
    ADD COLUMN IF NOT EXISTS receipt_code VARCHAR(100) UNIQUE;


CREATE TABLE IF NOT EXISTS claims (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    sale_id BIGINT NOT NULL,
    product_sku VARCHAR(100),
    reason TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDIENTE',
    created_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_claims_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
);



ALTER TABLE claims
    ADD COLUMN IF NOT EXISTS product_sku VARCHAR(100);


ALTER TABLE claims
    ADD COLUMN IF NOT EXISTS resolution VARCHAR(100);



CREATE TABLE IF NOT EXISTS supplier_orders (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    supplier_id BIGINT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'SOLICITADO',
    order_date TIMESTAMP NOT NULL,
    notes TEXT,
    CONSTRAINT fk_supplier_orders_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS supplier_order_items (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    supplier_order_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity_requested INT NOT NULL,
    quantity_received INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_supplier_order_items_order FOREIGN KEY (supplier_order_id) REFERENCES supplier_orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_supplier_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);



ALTER TABLE supplier_order_items
    ADD COLUMN IF NOT EXISTS notes VARCHAR(255);



ALTER TABLE products
    ADD COLUMN IF NOT EXISTS factory_code VARCHAR(100);



ALTER TABLE envios ADD COLUMN received_by VARCHAR(150);
ALTER TABLE envios ADD COLUMN evidence_photo VARCHAR(255);



ALTER TABLE envios ADD COLUMN verification_status VARCHAR(50) DEFAULT 'pendiente';
ALTER TABLE envios ADD COLUMN verification_notes VARCHAR(1000);



ALTER TABLE products
    ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(10,2) NOT NULL DEFAULT 0;
