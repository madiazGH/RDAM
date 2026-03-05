/**
 * @module middlewares/error
 * @description Middleware global de manejo de errores de Express.
 *              Captura todos los errores lanzados en controladores y middlewares.
 */

/**
 * Error handler global.
 * @param {Error} err - Error capturado.
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
    console.error('❌ Error:', err.message);

    // Si el error ya tiene un statusCode, lo usamos
    const statusCode = err.statusCode || 500;
    const mensaje = err.isOperational
        ? err.message
        : 'Error interno del servidor';

    res.status(statusCode).json({
        error: true,
        message: mensaje,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
}

/**
 * Clase de error operacional para errores controlados (4xx, etc.).
 */
class AppError extends Error {
    /**
     * @param {string} message - Mensaje de error.
     * @param {number} statusCode - Código HTTP.
     */
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}

module.exports = { errorHandler, AppError };
