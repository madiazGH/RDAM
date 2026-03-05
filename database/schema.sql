-- =============================================================
-- RDAM – Registro de Deudores Alimentarios Morosos
-- DDL para MySQL 8.0
-- Incluye campo password_hash en tabla usuarios
-- =============================================================

CREATE DATABASE IF NOT EXISTS rdam
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rdam;

-- ── Circunscripciones ───────────────────────────────────────
CREATE TABLE circunscripciones (
  id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(60) NOT NULL,
  sede VARCHAR(100) NOT NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_circ_nombre (nombre)
) ENGINE=InnoDB;

-- ── Roles ───────────────────────────────────────────────────
CREATE TABLE roles (
  id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre ENUM('CIUDADANO','INTERNO','ADMIN') NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rol_nombre (nombre)
) ENGINE=InnoDB;

-- ── Usuarios (con password_hash para Internos y Admins) ────
CREATE TABLE usuarios (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NULL,  -- NULL para ciudadanos (usan OTP)
  rol_id TINYINT UNSIGNED NOT NULL,
  circunscripcion_id TINYINT UNSIGNED NULL,
  nombre VARCHAR(80) NULL,
  apellido VARCHAR(80) NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usr_email (email),
  CONSTRAINT fk_usr_rol FOREIGN KEY (rol_id) REFERENCES roles(id),
  CONSTRAINT fk_usr_circ FOREIGN KEY (circunscripcion_id) REFERENCES circunscripciones(id)
) ENGINE=InnoDB;

-- ── Tokens de Autenticación (OTP) ──────────────────────────
CREATE TABLE tokens_auth (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expira_en DATETIME NOT NULL,
  usado TINYINT(1) NOT NULL DEFAULT 0,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_tok_usr FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ── Solicitudes ─────────────────────────────────────────────
CREATE TABLE solicitudes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero VARCHAR(20) NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  circunscripcion_id TINYINT UNSIGNED NOT NULL,
  cuil CHAR(13) NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  apellido VARCHAR(80) NOT NULL,
  sexo ENUM('MASCULINO','FEMENINO','OTRO') NOT NULL,
  localidad VARCHAR(100) NOT NULL,
  estado ENUM('PENDIENTE_PAGO','PAGADO','EMITIDO','RECHAZADO') NOT NULL DEFAULT 'PENDIENTE_PAGO',
  vence_pago_en DATETIME NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sol_numero (numero),
  CONSTRAINT fk_sol_usr FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_sol_circ FOREIGN KEY (circunscripcion_id) REFERENCES circunscripciones(id)
) ENGINE=InnoDB;

-- ── Pagos ───────────────────────────────────────────────────
CREATE TABLE pagos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  solicitud_id BIGINT UNSIGNED NOT NULL,
  gateway_tx_id VARCHAR(100) NOT NULL,
  gateway_payload JSON NULL,
  monto DECIMAL(10,2) NOT NULL,
  moneda CHAR(3) NOT NULL DEFAULT 'ARS',
  estado_pago ENUM('PENDIENTE','APROBADO','RECHAZADO','REVERTIDO') NOT NULL DEFAULT 'PENDIENTE',
  fecha_pago DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pago_gtx (gateway_tx_id),
  CONSTRAINT fk_pago_sol FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id)
) ENGINE=InnoDB;

-- ── Certificados ────────────────────────────────────────────
CREATE TABLE certificados (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  solicitud_id BIGINT UNSIGNED NOT NULL UNIQUE,
  pago_id BIGINT UNSIGNED NOT NULL,
  numero_cert VARCHAR(25) NOT NULL,
  hash_pdf CHAR(64) NULL,
  storage_path VARCHAR(512) NULL,
  fecha_emision DATE NOT NULL,
  fecha_vencimiento DATE NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cert_numero (numero_cert),
  CONSTRAINT fk_cert_sol FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id),
  CONSTRAINT fk_cert_pago FOREIGN KEY (pago_id) REFERENCES pagos(id)
) ENGINE=InnoDB;
