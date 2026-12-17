ALTER TABLE users
    ADD COLUMN demo_card_holder VARCHAR(80),
    ADD COLUMN demo_card_last_four VARCHAR(4),
    ADD COLUMN demo_card_expiry_month INTEGER,
    ADD COLUMN demo_card_expiry_year INTEGER;

ALTER TABLE sales ADD COLUMN demo_card_last_four VARCHAR(4);
