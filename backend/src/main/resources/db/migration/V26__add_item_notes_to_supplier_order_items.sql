ALTER TABLE supplier_order_items
    ADD COLUMN IF NOT EXISTS notes VARCHAR(255);
