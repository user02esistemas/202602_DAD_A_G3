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