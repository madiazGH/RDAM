-- =============================================================
-- RDAM – Datos iniciales (Seed)
-- Ejecutar después de schema.sql
-- =============================================================

USE rdam;

-- ── Roles ───────────────────────────────────────────────────
INSERT INTO roles (nombre) VALUES
  ('CIUDADANO'),
  ('INTERNO'),
  ('ADMIN');

-- ── Circunscripciones ───────────────────────────────────────
INSERT INTO circunscripciones (nombre, sede) VALUES
  ('Primera Circunscripción', 'Santa Fe'),
  ('Segunda Circunscripción', 'Rosario'),
  ('Tercera Circunscripción', 'Venado Tuerto'),
  ('Cuarta Circunscripción', 'Reconquista'),
  ('Quinta Circunscripción', 'Rafaela');

-- ── Usuarios de prueba ─────────────────────────────────────
-- Contraseña para ambos: Admin123!
-- Hash bcrypt generado con 10 salt rounds
INSERT INTO usuarios (email, password_hash, rol_id, circunscripcion_id, nombre, apellido) VALUES
  -- Admin global (sin circunscripción)
  ('admin@justiciasantafe.gob.ar',
   '$2b$10$ShuPwSVIifM62f84Uy4Bk.T2z34jDlFu1rOrdE9ynCXqd2fX2Q0mq',
   3, NULL, 'Carlos', 'Administrador'),
  -- Interno de la Primera Circunscripción (Santa Fe)
  ('interno.sf@justiciasantafe.gob.ar',
   '$2b$10$ShuPwSVIifM62f84Uy4Bk.T2z34jDlFu1rOrdE9ynCXqd2fX2Q0mq',
   2, 1, 'María', 'González'),
  -- Interno de la Segunda Circunscripción (Rosario)
  ('interno.ros@justiciasantafe.gob.ar',
   '$2b$10$ShuPwSVIifM62f84Uy4Bk.T2z34jDlFu1rOrdE9ynCXqd2fX2Q0mq',
   2, 2, 'Juan', 'Pérez');
