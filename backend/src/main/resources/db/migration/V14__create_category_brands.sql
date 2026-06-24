CREATE TABLE category_brands (
    category_id INT NOT NULL,
    brand_id INT NOT NULL,
    PRIMARY KEY (category_id, brand_id),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
);
