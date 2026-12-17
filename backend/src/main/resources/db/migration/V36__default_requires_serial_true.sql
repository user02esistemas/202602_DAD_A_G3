ALTER TABLE products
    ALTER COLUMN requires_serial SET DEFAULT TRUE;

UPDATE products
SET requires_serial = TRUE
WHERE requires_serial = FALSE;
