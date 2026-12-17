ALTER TABLE users ADD COLUMN saved_demo_card VARCHAR(20);

ALTER TABLE sales
    ADD COLUMN shipping_latitude DOUBLE PRECISION,
    ADD COLUMN shipping_longitude DOUBLE PRECISION,
    ADD COLUMN demo_card_id VARCHAR(20),
    ADD CONSTRAINT sales_shipping_point_valid CHECK (
        (shipping_latitude IS NULL AND shipping_longitude IS NULL)
        OR (shipping_latitude IS NOT NULL AND shipping_longitude IS NOT NULL
            AND shipping_latitude BETWEEN -90 AND 90
            AND shipping_longitude BETWEEN -180 AND 180)
    );
