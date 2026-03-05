/**
 * @module controllers/pagos
 * @description Controlador del webhook de pagos (PlusPagos simulado).
 *   Recibe la notificación de pago y actualiza el estado de la solicitud.
 */
const pool = require('../config/db');
const { AppError } = require('../middlewares/error.middleware');
const { webhookPagoSchema } = require('../validators/solicitudes.validator');

/**
 * POST /pagos/webhook
 * Simula la recepción de un webhook de la pasarela PlusPagos.
 * Endpoint público (sin autenticación).
 *
 * Recibe: { solicitud_numero, gateway_tx_id, monto }
 * Acciones:
 *   1. Busca la solicitud por número.
 *   2. Verifica que esté en estado PENDIENTE_PAGO.
 *   3. Crea el registro de pago como APROBADO.
 *   4. Actualiza la solicitud a PAGADO.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function webhookPlusPagos(req, res, next) {
    const connection = await pool.getConnection();
    try {
        // Validar entrada
        const { error, value } = webhookPagoSchema.validate(req.body);
        if (error) throw new AppError(error.details[0].message, 400);

        const { solicitud_numero, gateway_tx_id, monto } = value;

        await connection.beginTransaction();

        // Buscar solicitud
        const [solicitudes] = await connection.query(
            'SELECT id, estado FROM solicitudes WHERE numero = ? FOR UPDATE',
            [solicitud_numero]
        );

        if (solicitudes.length === 0) {
            throw new AppError('Solicitud no encontrada', 404);
        }

        const solicitud = solicitudes[0];

        if (solicitud.estado !== 'PENDIENTE_PAGO') {
            throw new AppError(
                `La solicitud no está pendiente de pago. Estado actual: ${solicitud.estado}`,
                409
            );
        }

        // Crear registro de pago
        await connection.query(
            `INSERT INTO pagos (solicitud_id, gateway_tx_id, gateway_payload, monto, estado_pago, fecha_pago)
       VALUES (?, ?, ?, ?, 'APROBADO', NOW())`,
            [
                solicitud.id,
                gateway_tx_id,
                JSON.stringify({ source: 'PlusPagos', webhook: true, ...value }),
                monto,
            ]
        );

        // Actualizar estado de solicitud
        await connection.query(
            "UPDATE solicitudes SET estado = 'PAGADO' WHERE id = ?",
            [solicitud.id]
        );

        await connection.commit();

        res.status(200).json({
            message: 'Pago procesado exitosamente',
            solicitud_numero,
            estado: 'PAGADO',
        });
    } catch (err) {
        await connection.rollback();
        next(err);
    } finally {
        connection.release();
    }
}

module.exports = { webhookPlusPagos };
