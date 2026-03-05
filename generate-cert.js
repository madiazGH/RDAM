/**
 * Script para generar certificados SSL autofirmados para desarrollo.
 * Usa la utilidad de Node.js (disponible desde Node 15+).
 * Uso: node generate-cert.js
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const certsDir = path.join(__dirname, 'certs');

if (!fs.existsSync(certsDir)) {
    fs.mkdirSync(certsDir);
}

const keyPath = path.join(certsDir, 'server.key');
const certPath = path.join(certsDir, 'server.cert');

if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    console.log('✅ Los certificados ya existen en ./certs/');
    process.exit(0);
}

// Buscar openssl en la instalación de Git (común en Windows)
function findOpenSSL() {
    // Intentar openssl directamente
    try {
        execSync('openssl version', { stdio: 'pipe' });
        return 'openssl';
    } catch { }

    // Buscar en Git for Windows
    const gitPaths = [
        'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
        'C:\\Program Files (x86)\\Git\\usr\\bin\\openssl.exe',
    ];
    for (const p of gitPaths) {
        if (fs.existsSync(p)) return `"${p}"`;
    }

    return null;
}

const openssl = findOpenSSL();
if (!openssl) {
    console.error('❌ No se encontró openssl. Instalá Git for Windows o OpenSSL y volvé a ejecutar.');
    process.exit(1);
}

console.log(`🔑 Generando certificados SSL autofirmados con: ${openssl}`);
const cmd = `${openssl} req -x509 -newkey rsa:2048 -keyout "${keyPath}" -out "${certPath}" -days 365 -nodes -subj "/CN=localhost"`;
execSync(cmd, { stdio: 'inherit' });
console.log('✅ Certificados generados en ./certs/');
