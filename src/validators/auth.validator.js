/**
 * @module validators/auth
 * @description Esquemas de validación Joi para los endpoints de autenticación.
 */
const Joi = require('joi');

/** Esquema para POST /auth/email — solicitar OTP */
const solicitarOTPSchema = Joi.object({
    email: Joi.string().email().max(254).required().messages({
        'string.email': 'El email no tiene un formato válido',
        'any.required': 'El email es requerido',
    }),
});

/** Esquema para POST /auth/verificar — verificar OTP */
const verificarOTPSchema = Joi.object({
    email: Joi.string().email().max(254).required().messages({
        'string.email': 'El email no tiene un formato válido',
        'any.required': 'El email es requerido',
    }),
    otp: Joi.string()
        .length(6)
        .pattern(/^\d{6}$/)
        .required()
        .messages({
            'string.length': 'El OTP debe tener 6 dígitos',
            'string.pattern.base': 'El OTP debe contener solo números',
            'any.required': 'El OTP es requerido',
        }),
});

/** Esquema para POST /auth/login — login clásico */
const loginSchema = Joi.object({
    email: Joi.string().email().max(254).required().messages({
        'string.email': 'El email no tiene un formato válido',
        'any.required': 'El email es requerido',
    }),
    password: Joi.string().min(6).max(128).required().messages({
        'string.min': 'La contraseña debe tener al menos 6 caracteres',
        'any.required': 'La contraseña es requerida',
    }),
});

module.exports = { solicitarOTPSchema, verificarOTPSchema, loginSchema };
