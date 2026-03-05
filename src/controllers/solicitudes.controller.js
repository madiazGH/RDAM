/**
 * @module controllers/solicitudes
 * @description Controlador de solicitudes para ciudadanos.
 *   - Crear solicitud de certificado.
 *   - Listar solicitudes propias.
 */
const pool = require('../config/db');
const { AppError } = require('../middlewares/error.middleware');
const { generarNumeroSolicitud } = require('../utils/helpers');
const {
    crearSolicitudSchema,
} = require('../validators/solicitudes.validator');

/**
 * POST /solicitudes
 * Crea una nueva solicitud de certificado de libre deuda alimentaria.
 * Solo accesible por CIUDADANO autenticado.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function crearSolicitud(req, res, next) {
    try {
        // Validar entrada
        const { error, value } = crearSolicitudSchema.validate(req.body);
        if (error) throw new AppError(error.details[0].message, 400);

        const { cuil, nombre, apellido, sexo, localidad, circunscripcion_id } = value;

        // Verificar que la circunscripción existe y está activa
        const [circs] = await pool.query(
            'SELECT id FROM circunscripciones WHERE id = ? AND activa = 1',
            [circunscripcion_id]
        );
        if (circs.length === 0) {
            throw new AppError('Circunscripción no encontrada o inactiva', 404);
        }

        // Generar número de solicitud único
        const numero = generarNumeroSolicitud();

        // Vencimiento de pago: 48 horas desde ahora
        const vencePagoEn = new Date(Date.now() + 48 * 60 * 60 * 1000);

        const [result] = await pool.query(
            `INSERT INTO solicitudes 
       (numero, usuario_id, circunscripcion_id, cuil, nombre, apellido, sexo, localidad, vence_pago_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                numero,
                req.usuario.id,
                circunscripcion_id,
                cuil,
                nombre,
                apellido,
                sexo,
                localidad,
                vencePagoEn,
            ]
        );

        res.status(201).json({
            message: 'Solicitud creada exitosamente',
            solicitud: {
                id: result.insertId,
                numero,
                estado: 'PENDIENTE_PAGO',
                vence_pago_en: vencePagoEn.toISOString(),
            },
        });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /solicitudes
 * Lista las solicitudes propias del ciudadano autenticado.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function listarPropias(req, res, next) {
    try {
        const [solicitudes] = await pool.query(
            `SELECT s.id, s.numero, s.cuil, s.nombre, s.apellido, s.sexo, 
              s.localidad, s.estado, s.vence_pago_en, s.creado_en,
              c.nombre AS circunscripcion
       FROM solicitudes s
       JOIN circunscripciones c ON s.circunscripcion_id = c.id
       WHERE s.usuario_id = ?
       ORDER BY s.creado_en DESC`,
            [req.usuario.id]
        );

        res.status(200).json({
            total: solicitudes.length,
            solicitudes,
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { crearSolicitud, listarPropias };
