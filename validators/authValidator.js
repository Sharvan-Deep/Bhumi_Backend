const Joi = require("joi");

const registerSchema = Joi.object({
    name: Joi.string().trim().min(2).max(50).required(),

    age: Joi.number().integer().min(1).max(120).required(),

    phone: Joi.string()
        .pattern(/^[0-9]{10}$/)
        .required(),

    email: Joi.string().email().required(),

    password: Joi.string().min(6).required()
});
const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
});


module.exports = {
    registerSchema,
    loginSchema
};