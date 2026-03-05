/**
 * @module services/email
 * @description Servicio de envío de emails (simulado con Nodemailer + Ethereal).
 *              En desarrollo, crea una cuenta de test de Ethereal automáticamente.
 */
const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Inicializa el transporter de Nodemailer.
 * Si no hay credenciales SMTP configuradas, crea una cuenta Ethereal de prueba.
 * @returns {Promise<import('nodemailer').Transporter>}
 */
async function getTransporter() {
    if (transporter) return transporter;

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.ethereal.email',
            port: parseInt(process.env.SMTP_PORT, 10) || 587,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    } else {
        // Crear cuenta de prueba Ethereal automáticamente
        const testAccount = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });
        console.log('📧 Cuenta Ethereal de prueba creada:', testAccount.user);
    }

    return transporter;
}

/**
 * Envía un email con el código OTP al ciudadano.
 * En modo desarrollo, muestra la URL de preview en consola.
 *
 * @param {string} destinatario - Email del destinatario.
 * @param {string} otp - Código OTP de 6 dígitos.
 * @returns {Promise<void>}
 */
async function enviarOTP(destinatario, otp) {
    const transport = await getTransporter();

    const info = await transport.sendMail({
        from: '"RDAM - Poder Judicial Santa Fe" <noreply@justiciasantafe.gob.ar>',
        to: destinatario,
        subject: 'Tu código de verificación - RDAM',
        text: `Tu código de verificación es: ${otp}\n\nEste código expira en ${process.env.OTP_EXPIRES_MINUTES || 10} minutos.\n\nSi no solicitaste este código, ignorá este email.`,
        html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 480px;">
        <h2 style="color: #1a56db;">RDAM - Poder Judicial de Santa Fe</h2>
        <p>Tu código de verificación es:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; 
                    color: #1a56db; background: #f0f4ff; padding: 16px; 
                    border-radius: 8px; text-align: center; margin: 16px 0;">
          ${otp}
        </div>
        <p style="color: #666;">Este código expira en ${process.env.OTP_EXPIRES_MINUTES || 10} minutos.</p>
        <p style="color: #999; font-size: 12px;">Si no solicitaste este código, ignorá este email.</p>
      </div>
    `,
    });

    // En desarrollo mostramos la URL de preview de Ethereal
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
        console.log(`📧 Preview del email OTP: ${previewUrl}`);
    }
    console.log(`📧 OTP enviado a: ${destinatario} | Código: ${otp}`);
}

module.exports = { enviarOTP };
