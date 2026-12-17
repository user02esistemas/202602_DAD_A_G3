DO $$
DECLARE
    p RECORD;
    missing_cnt INT;
    i INT;
    sn TEXT;
    sku_clean TEXT;
BEGIN
    FOR p IN SELECT id, sku, stock FROM products WHERE requires_serial = TRUE AND stock > 0 LOOP
        SELECT GREATEST(0, p.stock - COUNT(*)::INT)
        INTO missing_cnt
        FROM product_units
        WHERE product_id = p.id AND status = 'DISPONIBLE';

        IF missing_cnt > 0 THEN
            sku_clean := UPPER(REGEXP_REPLACE(COALESCE(p.sku, 'PRD' || p.id), '[^A-Za-z0-9]', '', 'g'));
            sku_clean := LEFT(CASE WHEN sku_clean = '' THEN 'PRD' || p.id ELSE sku_clean END, 6);

            FOR i IN 1..missing_cnt LOOP
                sn := 'SN-' || sku_clean || '-INI-' || p.id || '-' || LPAD(i::TEXT, 2, '0');
                WHILE EXISTS (SELECT 1 FROM product_units WHERE UPPER(serial_number) = UPPER(sn)) LOOP
                    sn := sn || '-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT), 1, 3));
                END LOOP;
                INSERT INTO product_units (product_id, serial_number, status, notes, created_at)
                VALUES (p.id, sn, 'DISPONIBLE', 'Serie inicial generada para stock existente', CURRENT_TIMESTAMP);
            END LOOP;
        END IF;
    END LOOP;
END $$;
