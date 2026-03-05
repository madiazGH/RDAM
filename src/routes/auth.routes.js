/**
 * @module routes/auth
 * @description Rutas de autenticación.
 */
const { Router } = require('express');
const {
    solicitarOTPHandler,
    verificarOTPHandler,
    loginHandler,
} = require('../controllers/auth.controller');

const router = Router();

/** POST /auth/email — Solicitar OTP (Ciudadano) */
router.post('/email', solicitarOTPHandler);

/** POST /auth/verificar — Verificar OTP y obtener JWT */
router.post('/verificar', verificarOTPHandler);

/** POST /auth/login — Login clásico (Interno/Admin) */
router.post('/login', loginHandler);

module.exports = router;
