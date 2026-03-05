/**
 * @module controllers/interno
 * @description Controlador para usuarios internos del Poder Judicial.
 *   - Listar solicitudes de su circunscripción.
 *   - Emitir certificado (generar PDF + cambiar estado a EMITIDO).
 */
const pool = require('../config/db');
const { AppError } = require('../middlewares/error.middleware');
const { generarNumeroCertificado } = require('../utils/helpers');
const { generarCertificadoPDF } = require('../services/pdf.service');

/**
 * GET /interno/solicitudes
 * Lista solicitudes filtradas por la circunscripción del usuario interno.
 * Soporta filtro por estado vía query param (?estado=PAGADO).
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function listarSolicitudes(req, res, next) {
    try {
        const circunscripcionId = req.usuario.circunscripcion_id;

        if (!circunscripcionId) {
            throw new AppError(
                'Usuario interno sin circunscripción asignada',
                403
            );
        }

        let query = `
      SELECT s.id, s.numero, s.cuil, s.nombre, s.apellido, s.sexo,
             s.localidad, s.estado, s.vence_pago_en, s.creado_en, s.actualizado_en,
             c.nombre AS circunscripcion,
             u.email AS solicitante_email
      FROM solicitudes s
      JOIN circunscripciones c ON s.circunscripcion_id = c.id
      JOIN usuarios u ON s.usuario_id = u.id
      WHERE s.circunscripcion_id = ?
    `;
        const params = [circunscripcionId];

        // Filtro opcional por estado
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

        query += ' ORDER BY s.creado_en DESC';

        const [solicitudes] = await pool.query(query, params);

        res.status(200).json({
            circunscripcion_id: circunscripcionId,
            total: solicitudes.length,
            solicitudes,
        });
    } catch (err) {
        next(err);
    }
}

/**
 * POST /interno/solicitudes/:id/emitir
 * Emite un certificado de libre deuda alimentaria:
 *   1. Verifica que la solicitud esté en estado PAGADO.
 *   2. Genera el PDF del certificado.
 *   3. Inserta en la tabla certificados.
 *   4. Cambia el estado de la solicitud a EMITIDO.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function emitirCertificado(req, res, next) {
    const connection = await pool.getConnection();
    try {
        const solicitudId = parseInt(req.params.id, 10);
        if (isNaN(solicitudId)) {
            throw new AppError('ID de solicitud inválido', 400);
        }

        const circunscripcionId = req.usuario.circunscripcion_id;

        await connection.beginTransaction();

        // Buscar solicitud con lock
        const [solicitudes] = await connection.query(
            `SELECT s.id, s.numero, s.cuil, s.nombre, s.apellido, s.estado,
              s.circunscripcion_id, c.nombre AS circunscripcion
       FROM solicitudes s
       JOIN circunscripciones c ON s.circunscripcion_id = c.id
       WHERE s.id = ? FOR UPDATE`,
            [solicitudId]
        );

        if (solicitudes.length === 0) {
            throw new AppError('Solicitud no encontrada', 404);
        }

        const solicitud = solicitudes[0];

        // Verificar que pertenece a la circunscripción del usuario
        if (solicitud.circunscripcion_id !== circunscripcionId) {
            throw new AppError(
                'No tiene permisos para emitir certificados de otra circunscripción',
                403
            );
        }

        // Verificar estado
        if (solicitud.estado !== 'PAGADO') {
            throw new AppError(
                `La solicitud debe estar en estado PAGADO para emitir. Estado actual: ${solicitud.estado}`,
                409
            );
        }

        // Buscar el pago aprobado
        const [pagos] = await connection.query(
            "SELECT id FROM pagos WHERE solicitud_id = ? AND estado_pago = 'APROBADO' LIMIT 1",
            [solicitudId]
        );

        if (pagos.length === 0) {
            throw new AppError('No se encontró un pago aprobado para esta solicitud', 409);
        }

        // Generar certificado
        const numeroCert = generarNumeroCertificado();
        const hoy = new Date();
        const fechaEmision = hoy.toISOString().split('T')[0];
        // Vencimiento: 90 días desde la emisión
        const vencimiento = new Date(hoy);
        vencimiento.setDate(vencimiento.getDate() + 90);
        const fechaVencimiento = vencimiento.toISOString().split('T')[0];

        // Generar PDF
        const { filePath, hashPdf } = await generarCertificadoPDF({
            numeroCert,
            nombre: solicitud.nombre,
            apellido: solicitud.apellido,
            cuil: solicitud.cuil,
            circunscripcion: solicitud.circunscripcion,
            fechaEmision,
            fechaVencimiento,
            numeroSolicitud: solicitud.numero,
        });

        // Insertar certificado en la BD
        await connection.query(
            `INSERT INTO certificados 
       (solicitud_id, pago_id, numero_cert, hash_pdf, storage_path, fecha_emision, fecha_vencimiento)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                solicitudId,
                pagos[0].id,
                numeroCert,
                hashPdf,
                filePath,
                fechaEmision,
                fechaVencimiento,
            ]
        );

        // Actualizar estado de la solicitud
        await connection.query(
            "UPDATE solicitudes SET estado = 'EMITIDO' WHERE id = ?",
            [solicitudId]
        );

        await connection.commit();

        res.status(201).json({
            message: 'Certificado emitido exitosamente',
            certificado: {
                numero_cert: numeroCert,
                fecha_emision: fechaEmision,
                fecha_vencimiento: fechaVencimiento,
                storage_path: filePath,
                hash_pdf: hashPdf,
            },
        });
    } catch (err) {
        await connection.rollback();
        next(err);
    } finally {
        connection.release();
    }
}

module.exports = { listarSolicitudes, emitirCertificado };
