/**
 * @module routes/interno
 * @description Rutas para usuarios internos del Poder Judicial.
 */
const { Router } = require('express');
const { verificarToken, requiereRol } = require('../middlewares/auth.middleware');
const {
    listarSolicitudes,
    emitirCertificado,
} = require('../controllers/interno.controller');

const router = Router();

// Todas las rutas requieren autenticación de INTERNO
router.use(verificarToken, requiereRol('INTERNO'));

/** GET /interno/solicitudes — Listar solicitudes de la circunscripción */
router.get('/solicitudes', listarSolicitudes);

/** POST /interno/solicitudes/:id/emitir — Emitir certificado */
router.post('/solicitudes/:id/emitir', emitirCertificado);

module.exports = router;
