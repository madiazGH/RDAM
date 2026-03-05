/**
 * @module controllers/auth
 * @description Controlador de autenticación.
 *   - Flujo Ciudadano: OTP por email (passwordless).
 *   - Flujo Interno/Admin: login clásico con contraseña.
 */
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { AppError } = require('../middlewares/error.middleware');
const { generarOTP, hashSHA256 } = require('../utils/helpers');
const { enviarOTP } = require('../services/email.service');
const {
    solicitarOTPSchema,
    verificarOTPSchema,
    loginSchema,
} = require('../validators/auth.validator');

/**
 * Nombres de rol indexados por ID (cache liviano).
 * Se carga al arrancar si es necesario; por seguridad usamos query directo.
 */
const ROL_NOMBRES = { 1: 'CIUDADANO', 2: 'INTERNO', 3: 'ADMIN' };

/**
 * POST /auth/email
 * Genera un OTP de 6 dígitos y lo envía por email al ciudadano.
 * Si el ciudadano no existe, lo crea automáticamente con rol CIUDADANO.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function solicitarOTPHandler(req, res, next) {
    try {
        // Validar entrada
        const { error, value } = solicitarOTPSchema.validate(req.body);
        if (error) throw new AppError(error.details[0].message, 400);

        const { email } = value;

        // Buscar o crear usuario ciudadano
        let [rows] = await pool.query(
            'SELECT id, rol_id, activo FROM usuarios WHERE email = ?',
            [email]
        );

        let usuarioId;

        if (rows.length === 0) {
            // Auto-registrar como ciudadano (rol_id = 1)
            const [result] = await pool.query(
                'INSERT INTO usuarios (email, rol_id) VALUES (?, 1)',
                [email]
            );
            usuarioId = result.insertId;
        } else {
            const usuario = rows[0];

            // Solo ciudadanos pueden usar OTP
            if (usuario.rol_id !== 1) {
                throw new AppError(
                    'Este email está registrado como usuario interno. Usá /auth/login',
                    400
                );
            }

            if (!usuario.activo) {
                throw new AppError('Usuario desactivado', 403);
            }

            usuarioId = usuario.id;
        }

        // Invalidar tokens previos no usados
        await pool.query(
            'UPDATE tokens_auth SET usado = 1 WHERE usuario_id = ? AND usado = 0',
            [usuarioId]
        );

        // Generar y guardar OTP
        const otp = generarOTP();
        const otpHash = hashSHA256(otp);
        const minutosExpiracion = parseInt(process.env.OTP_EXPIRES_MINUTES, 10) || 10;
        const expiraEn = new Date(Date.now() + minutosExpiracion * 60 * 1000);

        await pool.query(
            'INSERT INTO tokens_auth (usuario_id, token_hash, expira_en) VALUES (?, ?, ?)',
            [usuarioId, otpHash, expiraEn]
        );

        // Enviar OTP por email (simulado)
        await enviarOTP(email, otp);

        res.status(200).json({
            message: `Código OTP enviado a ${email}. Expira en ${minutosExpiracion} minutos.`,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * POST /auth/verificar
 * Verifica el OTP enviado por email y emite un JWT.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function verificarOTPHandler(req, res, next) {
    try {
        // Validar entrada
        const { error, value } = verificarOTPSchema.validate(req.body);
        if (error) throw new AppError(error.details[0].message, 400);

        const { email, otp } = value;

        // Buscar usuario
        const [usuarios] = await pool.query(
            'SELECT id, email, rol_id, circunscripcion_id, activo FROM usuarios WHERE email = ?',
            [email]
        );

        if (usuarios.length === 0) {
            throw new AppError('Email no registrado. Solicitá un OTP primero.', 404);
        }

        const usuario = usuarios[0];
        if (!usuario.activo) throw new AppError('Usuario desactivado', 403);

        // Buscar token válido (no usado, no expirado)
        const otpHash = hashSHA256(otp);
        const [tokens] = await pool.query(
            `SELECT id FROM tokens_auth 
       WHERE usuario_id = ? AND token_hash = ? AND usado = 0 AND expira_en > NOW()
       ORDER BY creado_en DESC LIMIT 1`,
            [usuario.id, otpHash]
        );

        if (tokens.length === 0) {
            throw new AppError('OTP inválido o expirado', 401);
        }

        // Marcar token como usado
        await pool.query('UPDATE tokens_auth SET usado = 1 WHERE id = ?', [
            tokens[0].id,
        ]);

        // Emitir JWT
        const payload = {
            id: usuario.id,
            email: usuario.email,
            rol: ROL_NOMBRES[usuario.rol_id] || 'CIUDADANO',
            circunscripcion_id: usuario.circunscripcion_id,
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || '8h',
        });

        res.status(200).json({
            message: 'Autenticación exitosa',
            token,
            usuario: payload,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * POST /auth/login
 * Login clásico con email + contraseña para usuarios Internos y Administradores.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function loginHandler(req, res, next) {
    try {
        // Validar entrada
        const { error, value } = loginSchema.validate(req.body);
        if (error) throw new AppError(error.details[0].message, 400);

        const { email, password } = value;

        // Buscar usuario con password_hash
        const [usuarios] = await pool.query(
            `SELECT u.id, u.email, u.password_hash, u.rol_id, u.circunscripcion_id, 
              u.nombre, u.apellido, u.activo
       FROM usuarios u
       WHERE u.email = ?`,
            [email]
        );

        if (usuarios.length === 0) {
            throw new AppError('Credenciales inválidas', 401);
        }

        const usuario = usuarios[0];

        // Solo Internos y Admins pueden usar login con password
        if (usuario.rol_id === 1) {
            throw new AppError(
                'Los ciudadanos deben autenticarse vía /auth/email',
                400
            );
        }

        if (!usuario.activo) throw new AppError('Usuario desactivado', 403);

        if (!usuario.password_hash) {
            throw new AppError('Contraseña no configurada. Contacte al administrador.', 401);
        }

        // Verificar contraseña
        const passwordValida = await bcrypt.compare(password, usuario.password_hash);
        if (!passwordValida) {
            throw new AppError('Credenciales inválidas', 401);
        }

        // Emitir JWT
        const payload = {
            id: usuario.id,
            email: usuario.email,
            rol: ROL_NOMBRES[usuario.rol_id],
            circunscripcion_id: usuario.circunscripcion_id,
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || '8h',
        });

        res.status(200).json({
            message: 'Login exitoso',
            token,
            usuario: {
                ...payload,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
            },
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { solicitarOTPHandler, verificarOTPHandler, loginHandler };
