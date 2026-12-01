CREATE DATABASE IF NOT EXISTS papeleria_dgeti
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE papeleria_dgeti;

CREATE TABLE IF NOT EXISTS productos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(30) NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    categoria VARCHAR(30) NOT NULL,
    precio DECIMAL(10,2) NOT NULL,
    cantidad INT NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_productos_codigo (codigo),
    KEY idx_productos_nombre (nombre),
    KEY idx_productos_categoria (categoria)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos de demostración. Ejecutar este bloque solo si la tabla está vacía.
INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'PAP-001', 'Cuaderno profesional', 'Papelería', 48.50, 20
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'PAP-001');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'PAP-002', 'Cartulina blanca', 'Papelería', 8.00, 3
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'PAP-002');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'PAP-003', 'Resma de hojas tamaño carta', 'Papelería', 105.00, 12
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'PAP-003');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'ESC-001', 'Bolígrafo azul', 'Escritura', 7.50, 50
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'ESC-001');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'ESC-002', 'Marcador permanente', 'Escritura', 18.00, 4
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'ESC-002');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'ESC-003', 'Lápiz HB', 'Escritura', 5.00, 35
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'ESC-003');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'ESC-004', 'Corrector líquido', 'Escritura', 16.00, 2
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'ESC-004');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'ELE-001', 'Memoria USB 32 GB', 'Electrónica', 95.00, 8
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'ELE-001');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'ELE-002', 'Audífonos básicos', 'Electrónica', 79.00, 4
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'ELE-002');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'SER-001', 'Impresión blanco y negro', 'Servicios', 1.50, 100
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'SER-001');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'SER-002', 'Engargolado', 'Servicios', 35.00, 10
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'SER-002');

INSERT INTO productos (codigo, nombre, categoria, precio, cantidad)
SELECT 'PAP-004', 'Folder tamaño carta', 'Papelería', 6.00, 25
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE codigo = 'PAP-004');
