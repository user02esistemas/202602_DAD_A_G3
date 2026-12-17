ALTER TABLE products
    ADD COLUMN IF NOT EXISTS requires_serial BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS product_units (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    serial_number VARCHAR(100) NOT NULL UNIQUE,
    supplier_order_item_id BIGINT REFERENCES supplier_order_items(id),
    sale_item_id BIGINT REFERENCES sale_items(id),
    status VARCHAR(40) NOT NULL DEFAULT 'DISPONIBLE',
    notes VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sold_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_product_units_product_status
    ON product_units (product_id, status);
CREATE INDEX IF NOT EXISTS idx_product_units_sale_item
    ON product_units (sale_item_id);
CREATE INDEX IF NOT EXISTS idx_product_units_supplier_item
    ON product_units (supplier_order_item_id);

ALTER TABLE claims
    ADD COLUMN IF NOT EXISTS product_unit_id BIGINT REFERENCES product_units(id),
    ADD COLUMN IF NOT EXISTS serial_number VARCHAR(100);
