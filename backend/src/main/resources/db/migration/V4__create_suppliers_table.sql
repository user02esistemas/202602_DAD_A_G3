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