/**
 * @module server
 * @description Punto de entrada de la aplicación.
 *              Carga variables de entorno, verifica la conexión a MySQL
 *              e inicia el servidor HTTPS.
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const https = require('https');
const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;

// Rutas a los archivos del certificado SSL
const SSL_KEY_PATH = path.resolve(process.env.SSL_KEY_PATH || './certs/server.key');
const SSL_CERT_PATH = path.resolve(process.env.SSL_CERT_PATH || './certs/server.cert');

/**
 * Inicia el servidor HTTPS verificando primero la conexión a la base de datos.
 */
async function iniciar() {
    try {
        // Verificar que existan los certificados SSL
        if (!fs.existsSync(SSL_KEY_PATH) || !fs.existsSync(SSL_CERT_PATH)) {
            console.error('❌ No se encontraron los certificados SSL.');
            console.error(`   Key : ${SSL_KEY_PATH}`);
            console.error(`   Cert: ${SSL_CERT_PATH}`);
            console.error('   Ejecutá "node generate-cert.js" para generar certificados de desarrollo.');
            process.exit(1);
        }

        // Verificar conexión a MySQL
        const connection = await pool.getConnection();
        console.log('✅ Pool MySQL conectado — Base de datos:', process.env.DB_NAME);
        connection.release();

        // Leer certificados y crear servidor HTTPS
        const sslOptions = {
            key: fs.readFileSync(SSL_KEY_PATH),
            cert: fs.readFileSync(SSL_CERT_PATH),
        };

        https.createServer(sslOptions, app).listen(PORT, () => {
            console.log(`🔒 Servidor RDAM (HTTPS) corriendo en https://localhost:${PORT}`);
            console.log(`📋 Endpoints disponibles:`);
            console.log(`   POST   /auth/email               → Solicitar OTP (Ciudadano)`);
            console.log(`   POST   /auth/verificar            → Verificar OTP`);
            console.log(`   POST   /auth/login                → Login (Interno/Admin)`);
            console.log(`   POST   /solicitudes               → Crear solicitud (Ciudadano)`);
            console.log(`   GET    /solicitudes               → Mis solicitudes (Ciudadano)`);
            console.log(`   POST   /pagos/webhook             → Webhook PlusPagos (público)`);
            console.log(`   GET    /interno/solicitudes        → Solicitudes (Interno)`);
            console.log(`   POST   /interno/solicitudes/:id/emitir → Emitir certificado`);
            console.log(`   GET    /admin/solicitudes          → Todas las solicitudes (Admin)`);
            console.log(`   GET    /health                     → Health check`);
        });
    } catch (error) {
        console.error('❌ No se pudo iniciar el servidor:', error.message);
        console.error('   Verificá que MySQL esté corriendo y las credenciales en .env sean correctas.');
        process.exit(1);
    }
}

iniciar();
