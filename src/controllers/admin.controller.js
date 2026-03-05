/**
 * @module controllers/admin
 * @description Controlador para administradores.
 *   - Vista global de todas las solicitudes sin restricción geográfica.
 */
const pool = require('../config/db');
const { AppError } = require('../middlewares/error.middleware');

/**
 * GET /admin/solicitudes
 * Lista todas las solicitudes del sistema sin restricción de circunscripción.
 * Soporta filtros opcionales por estado y circunscripcion_id via query params.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function listarTodasSolicitudes(req, res, next) {
    try {
        let query = `
      SELECT s.id, s.numero, s.cuil, s.nombre, s.apellido, s.sexo,
             s.localidad, s.estado, s.vence_pago_en, s.creado_en, s.actualizado_en,
             c.nombre AS circunscripcion,
             c.id AS circunscripcion_id,
             u.email AS solicitante_email
      FROM solicitudes s
      JOIN circunscripciones c ON s.circunscripcion_id = c.id
      JOIN usuarios u ON s.usuario_id = u.id
      WHERE 1=1
    `;
        const params = [];

        // Filtro por estado
        if (req.query.estado) {
            const estadosValidos = ['PENDIENTE_PAGO', 'PAGADO', 'EMITIDO', 'RECHAZADO'];
            if (!estadosValidos.includes(req.query.estado.toUpperCase())) {
                throw new AppError(
                    `Estado inválido. Valores permitidos: ${estadosValidos.join(', ')}`,
                    400
                );
            }
            query += ' AND s.estado = ?';
            params.push(req.query.estado.toUpperCase());
        }

        // Filtro por circunscripción
        if (req.query.circunscripcion_id) {
            query += ' AND s.circunscripcion_id = ?';
            params.push(parseInt(req.query.circunscripcion_id, 10));
        }

        query += ' ORDER BY s.creado_en DESC';

        const [solicitudes] = await pool.query(query, params);

        res.status(200).json({
            total: solicitudes.length,
            solicitudes,
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { listarTodasSolicitudes };
