CREATE TABLE pedaletas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    tipo VARCHAR(20) NOT NULL DEFAULT 'Normal',
    capacidad INT NOT NULL DEFAULT 4,
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE reservas (
    id SERIAL PRIMARY KEY,
    pedaleta_id INT NOT NULL REFERENCES pedaletas(id),
    nombre_cliente VARCHAR(100) NOT NULL,
    telefono_cliente VARCHAR(20) NOT NULL,
    fecha_hora_inicio TIMESTAMP NOT NULL,
    fecha_hora_fin TIMESTAMP NOT NULL,
    duracion_minutos INT NOT NULL,
    precio_total DECIMAL(10, 2) NOT NULL,
    canal VARCHAR(20) NOT NULL DEFAULT 'Online',
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente'
);

CREATE TABLE gastos_zodiac (
    id SERIAL PRIMARY KEY,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    litros DECIMAL(10, 2) NOT NULL,
    importe_euros DECIMAL(10, 2) NOT NULL,
    concepto VARCHAR(150) NOT NULL
);

CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    rol VARCHAR(30) NOT NULL DEFAULT 'CoPropietario'
);

INSERT INTO pedaletas (nombre, tipo, capacidad, activa) VALUES
    ('Pedaleta 1', 'Normal', 4, TRUE),
    ('Pedaleta 2', 'Normal', 4, TRUE),
    ('Pedaleta 3', 'Normal', 4, TRUE),
    ('Pedaleta 4', 'Normal', 4, TRUE),
    ('Pedaleta 5', 'Normal', 4, TRUE),
    ('Pedaleta 6', 'Normal', 4, TRUE),
    ('Pedaleta 7', 'Normal', 4, TRUE),
    ('Pedaleta Tobogán 1', 'Tobogan', 4, TRUE),
    ('Pedaleta Tobogán 2', 'Tobogan', 4, TRUE);
