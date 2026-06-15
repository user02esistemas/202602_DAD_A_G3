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
