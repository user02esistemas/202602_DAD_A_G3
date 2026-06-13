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