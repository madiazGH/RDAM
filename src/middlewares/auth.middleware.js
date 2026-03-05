/**
 * @module middlewares/auth
 * @description Middlewares de autenticación (JWT) y autorización (roles).
 */
const jwt = require('jsonwebtoken');
const { AppError } = require('./error.middleware');

/**
 * Middleware que verifica el token JWT del header Authorization.
 * Adjunta la información decodificada a `req.usuario`.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
function verificarToken(req, _res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('Token de autenticación requerido', 401);
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Adjuntar datos del usuario al request
        req.usuario = {
            id: decoded.id,
            email: decoded.email,
            rol: decoded.rol,
            circunscripcion_id: decoded.circunscripcion_id || null,
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return next(new AppError('Token inválido', 401));
        }
        if (error.name === 'TokenExpiredError') {
            return next(new AppError('Token expirado', 401));
        }
        next(error);
    }
}

/**
 * Factory de middleware que restringe el acceso a los roles especificados.
 *
 * @param {...string} rolesPermitidos - Roles que pueden acceder (ej. 'CIUDADANO', 'INTERNO', 'ADMIN').
 * @returns {import('express').RequestHandler}
 *
 * @example
 * router.get('/ruta', verificarToken, requiereRol('ADMIN', 'INTERNO'), controller);
 */
function requiereRol(...rolesPermitidos) {
    return (req, _res, next) => {
        if (!req.usuario) {
            return next(new AppError('No autenticado', 401));
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return next(
                new AppError('No tiene permisos para acceder a este recurso', 403)
            );
        }

        next();
    };
}

module.exports = { verificarToken, requiereRol };
