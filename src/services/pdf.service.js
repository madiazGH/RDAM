/**
 * @module services/pdf
 * @description Servicio de generación de certificados PDF con PDFKit.
 */
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Directorio donde se almacenan los PDFs generados
const STORAGE_DIR = path.join(__dirname, '..', '..', 'storage', 'certificados');

// Asegurar que el directorio existe
if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

/**
 * Genera un certificado PDF de Libre Deuda Alimentaria.
 *
 * @param {Object} datos - Datos para el certificado.
 * @param {string} datos.numeroCert - Número del certificado.
 * @param {string} datos.nombre - Nombre del solicitante.
 * @param {string} datos.apellido - Apellido del solicitante.
 * @param {string} datos.cuil - CUIL del solicitante.
 * @param {string} datos.circunscripcion - Nombre de la circunscripción.
 * @param {string} datos.fechaEmision - Fecha de emisión (YYYY-MM-DD).
 * @param {string} datos.fechaVencimiento - Fecha de vencimiento (YYYY-MM-DD).
 * @param {string} datos.numeroSolicitud - Número de la solicitud.
 * @returns {Promise<{filePath: string, hashPdf: string}>}
 */
async function generarCertificadoPDF(datos) {
    return new Promise((resolve, reject) => {
        const fileName = `${datos.numeroCert}.pdf`;
        const filePath = path.join(STORAGE_DIR, fileName);
        const relativePath = `storage/certificados/${fileName}`;

        const doc = new PDFDocument({
            size: 'A4',
            margin: 50,
            info: {
                Title: `Certificado ${datos.numeroCert}`,
                Author: 'Poder Judicial de Santa Fe - RDAM',
            },
        });

        // Pipe a archivo y calcular hash simultáneamente
        const writeStream = fs.createWriteStream(filePath);
        const hash = crypto.createHash('sha256');

        doc.pipe(writeStream);
        doc.on('data', (chunk) => hash.update(chunk));

        // ── Encabezado ──────────────────────────────────────────
        doc
            .fontSize(10)
            .fillColor('#666666')
            .text('PODER JUDICIAL DE LA PROVINCIA DE SANTA FE', { align: 'center' })
            .moveDown(0.3);

        doc
            .fontSize(18)
            .fillColor('#1a56db')
            .text('CERTIFICADO DE LIBRE DEUDA ALIMENTARIA', { align: 'center' })
            .moveDown(0.5);

        doc
            .fontSize(12)
            .fillColor('#333333')
            .text(`Certificado N°: ${datos.numeroCert}`, { align: 'center' })
            .moveDown(1.5);

        // ── Línea divisoria ─────────────────────────────────────
        doc
            .moveTo(50, doc.y)
            .lineTo(545, doc.y)
            .strokeColor('#1a56db')
            .lineWidth(2)
            .stroke()
            .moveDown(1);

        // ── Cuerpo ──────────────────────────────────────────────
        doc
            .fontSize(12)
            .fillColor('#000000')
            .text(
                `Se certifica que ${datos.apellido}, ${datos.nombre} ` +
                `(CUIL: ${datos.cuil}) NO registra deuda alimentaria pendiente ` +
                `en el Registro de Deudores Alimentarios Morosos de la Provincia ` +
                `de Santa Fe.`,
                { align: 'justify', lineGap: 6 }
            )
            .moveDown(1.5);

        // ── Datos del certificado ───────────────────────────────
        const datosTabla = [
            ['Solicitud N°', datos.numeroSolicitud],
            ['Circunscripción', datos.circunscripcion],
            ['Fecha de emisión', datos.fechaEmision],
            ['Fecha de vencimiento', datos.fechaVencimiento],
        ];

        datosTabla.forEach(([label, value]) => {
            doc
                .fontSize(11)
                .fillColor('#666666')
                .text(`${label}: `, { continued: true })
                .fillColor('#000000')
                .text(value);
            doc.moveDown(0.3);
        });

        doc.moveDown(2);

        // ── Pie ─────────────────────────────────────────────────
        doc
            .moveTo(50, doc.y)
            .lineTo(545, doc.y)
            .strokeColor('#cccccc')
            .lineWidth(1)
            .stroke()
            .moveDown(0.5);

        doc
            .fontSize(9)
            .fillColor('#999999')
            .text(
                'Este certificado fue emitido de forma electrónica por el sistema RDAM. ' +
                'Tiene validez legal según la normativa vigente.',
                { align: 'center' }
            )
            .moveDown(0.3)
            .text(
                `Verificar autenticidad en: https://rdam.justiciasantafe.gob.ar/verificar/${datos.numeroCert}`,
                { align: 'center' }
            );

        // Finalizar documento
        doc.end();

        writeStream.on('finish', () => {
            const hashPdf = hash.digest('hex');
            resolve({ filePath: relativePath, hashPdf });
        });

        writeStream.on('error', reject);
    });
}

module.exports = { generarCertificadoPDF };
