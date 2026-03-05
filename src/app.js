/**
 * @module app
 * @description Configuración principal de la aplicación Express.
 *              Registra middlewares globales, rutas y el error handler.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { errorHandler } = require('./middlewares/error.middleware');

// Importar rutas
const authRoutes = require('./routes/auth.routes');
const solicitudesRoutes = require('./routes/solicitudes.routes');
const pagosRoutes = require('./routes/pagos.routes');
const internoRoutes = require('./routes/interno.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

// ── Middlewares globales ────────────────────────────────────
app.use(helmet());                    // Headers de seguridad
app.use(cors());                      // CORS habilitado
app.use(morgan('dev'));               // Logging HTTP
app.use(express.json());             // Parseo de body JSON
app.use(express.urlencoded({ extended: true }));

// ── Health check ────────────────────────────────────────────
app.get('/health', (_req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ── Registro de rutas ───────────────────────────────────────
app.use('/auth', authRoutes);
app.use('/solicitudes', solicitudesRoutes);
app.use('/pagos', pagosRoutes);
app.use('/interno', internoRoutes);
app.use('/admin', adminRoutes);

// ── Ruta 404 ────────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({
        error: true,
        message: 'Ruta no encontrada',
    });
});

// ── Error handler global ────────────────────────────────────
app.use(errorHandler);

module.exports = app;
