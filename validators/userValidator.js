const Joi = require("joi");

const accountStatusSchema = Joi.object({
    accountStatus: Joi.string().valid("active", "blocked").required(),
});

const roleSchema = Joi.object({
    role: Joi.string().valid("user", "admin").required(),
});

module.exports = {
    accountStatusSchema,
    roleSchema,
};