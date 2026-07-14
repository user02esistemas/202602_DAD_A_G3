ALTER TABLE envios ADD COLUMN verification_status VARCHAR(50) DEFAULT 'pendiente';
ALTER TABLE envios ADD COLUMN verification_notes VARCHAR(1000);
