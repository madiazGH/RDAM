/**
 * @module routes/solicitudes
 * @description Rutas de solicitudes para ciudadanos autenticados.
 */
const { Router } = require('express');
const { verificarToken, requiereRol } = require('../middlewares/auth.middleware');
const {
    crearSolicitud,
    listarPropias,
} = require('../controllers/solicitudes.controller');

const router = Router();

// Todas las rutas requieren autenticación de CIUDADANO
router.use(verificarToken, requiereRol('CIUDADANO'));

/** POST /solicitudes — Crear nueva solicitud */
router.post('/', crearSolicitud);

/** GET /solicitudes — Listar solicitudes propias */
router.get('/', listarPropias);

module.exports = router;
