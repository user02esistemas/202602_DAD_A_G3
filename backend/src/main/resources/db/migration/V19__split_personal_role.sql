-- Eliminar rol PERSONAL y agregar CAJERO y ALMACENERO
DELETE FROM users WHERE role_id = (SELECT id FROM roles WHERE name = 'PERSONAL');
DELETE FROM roles WHERE name = 'PERSONAL';

INSERT INTO roles (name) VALUES ('CAJERO');
INSERT INTO roles (name) VALUES ('ALMACENERO');
