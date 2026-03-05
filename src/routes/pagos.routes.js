/**
 * @module routes/pagos
 * @description Rutas de pagos (webhook público de PlusPagos).
 */
const { Router } = require('express');
const { webhookPlusPagos } = require('../controllers/pagos.controller');

const router = Router();

/** POST /pagos/webhook — Webhook público de PlusPagos (sin autenticación) */
router.post('/webhook', webhookPlusPagos);

module.exports = router;
