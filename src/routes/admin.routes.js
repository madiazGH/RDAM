/**
 * @module routes/admin
 * @description Rutas para administradores.
 */
const { Router } = require('express');
const { verificarToken, requiereRol } = require('../middlewares/auth.middleware');
const {
    listarTodasSolicitudes,
} = require('../controllers/admin.controller');

const router = Router();

// Todas las rutas requieren autenticación de ADMIN
router.use(verificarToken, requiereRol('ADMIN'));

/** GET /admin/solicitudes — Listar todas las solicitudes (vista global) */
router.get('/solicitudes', listarTodasSolicitudes);

module.exports = router;
