/**
 * @module validators/solicitudes
 * @description Esquemas de validación Joi para los endpoints de solicitudes.
 */
const Joi = require('joi');

/** Esquema para POST /solicitudes — crear solicitud */
const crearSolicitudSchema = Joi.object({
    cuil: Joi.string()
        .pattern(/^\d{2}-\d{8}-\d{1}$/)
        .required()
        .messages({
            'string.pattern.base': 'El CUIL debe tener el formato XX-XXXXXXXX-X',
            'any.required': 'El CUIL es requerido',
        }),
    nombre: Joi.string().min(2).max(80).required().messages({
        'string.min': 'El nombre debe tener al menos 2 caracteres',
        'any.required': 'El nombre es requerido',
    }),
    apellido: Joi.string().min(2).max(80).required().messages({
        'string.min': 'El apellido debe tener al menos 2 caracteres',
        'any.required': 'El apellido es requerido',
    }),
    sexo: Joi.string()
        .valid('MASCULINO', 'FEMENINO', 'OTRO')
        .required()
        .messages({
            'any.only': 'El sexo debe ser MASCULINO, FEMENINO u OTRO',
            'any.required': 'El sexo es requerido',
        }),
    localidad: Joi.string().min(2).max(100).required().messages({
        'string.min': 'La localidad debe tener al menos 2 caracteres',
        'any.required': 'La localidad es requerida',
    }),
    circunscripcion_id: Joi.number().integer().positive().required().messages({
        'number.base': 'El ID de circunscripción debe ser un número',
        'any.required': 'La circunscripción es requerida',
    }),
});

/** Esquema para POST /pagos/webhook — webhook PlusPagos */
const webhookPagoSchema = Joi.object({
    solicitud_numero: Joi.string().required().messages({
        'any.required': 'El número de solicitud es requerido',
    }),
    gateway_tx_id: Joi.string().max(100).required().messages({
        'any.required': 'El gateway_tx_id es requerido',
    }),
    monto: Joi.number().positive().precision(2).required().messages({
        'number.positive': 'El monto debe ser positivo',
        'any.required': 'El monto es requerido',
    }),
});

module.exports = { crearSolicitudSchema, webhookPagoSchema };
