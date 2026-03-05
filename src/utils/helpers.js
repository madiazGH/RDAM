/**
 * @module utils/helpers
 * @description Funciones utilitarias compartidas.
 */
const crypto = require('crypto');

/**
 * Genera un código OTP numérico de 6 dígitos.
 * @returns {string} Código OTP de 6 dígitos.
 */
function generarOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Genera un hash SHA-256 de un string dado.
 * @param {string} data - Dato a hashear.
 * @returns {string} Hash hexadecimal de 64 caracteres.
 */
function hashSHA256(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Genera un número de solicitud único con formato RDAM-YYYYMMDD-XXXXX.
 * @returns {string} Número de solicitud.
 */
function generarNumeroSolicitud() {
    const fecha = new Date();
    const yyyy = fecha.getFullYear();
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    const aleatorio = Math.floor(10000 + Math.random() * 90000);
    return `RDAM-${yyyy}${mm}${dd}-${aleatorio}`;
}

/**
 * Genera un número de certificado único con formato CERT-YYYYMMDD-XXXXX.
 * @returns {string} Número de certificado.
 */
function generarNumeroCertificado() {
    const fecha = new Date();
    const yyyy = fecha.getFullYear();
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    const aleatorio = Math.floor(10000 + Math.random() * 90000);
    return `CERT-${yyyy}${mm}${dd}-${aleatorio}`;
}

module.exports = {
    generarOTP,
    hashSHA256,
    generarNumeroSolicitud,
    generarNumeroCertificado,
};
