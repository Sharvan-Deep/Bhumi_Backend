const Joi = require("joi");

const createEventSchema = Joi.object({
    eventName: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required(),

    description: Joi.string()
        .trim()
        .min(10)
        .max(2000)
        .required(),

    date: Joi.date()
        .required(),

    location: Joi.string()
        .trim()
        .min(2)
        .max(200)
        .required(),

    status: Joi.string()
        .valid("upcoming", "ongoing", "completed", "cancelled")
        .default("upcoming"),

    eventImage: Joi.string()
        .uri(),

    beneficiaries: Joi.number()
        .integer()
        .min(0)
        .required(),

    requiredFunds: Joi.number()
        .min(0)
        .required(),

    volunteersEnabled: Joi.boolean(),
    volunteersNeeded: Joi.number().integer().min(0)
});

const updateEventSchema = Joi.object({
    eventName: Joi.string().trim().min(2).max(100),
    description: Joi.string().trim().min(10).max(2000),
    date: Joi.date(),
    location: Joi.string().trim().min(2).max(200),
    status: Joi.string().valid("upcoming", "ongoing", "completed", "cancelled"),
    eventImage: Joi.string().uri(),
    beneficiaries: Joi.number().integer().min(0),
    requiredFunds: Joi.number().min(0),
    volunteersEnabled: Joi.boolean(),
    volunteersNeeded: Joi.number().integer().min(0)
}).min(1);

const  updateEventFundsSchema = Joi.object({
    requiredFunds: Joi.number().min(0),

    allocatedFunds: Joi.number().min(0),

    fundsUsed: Joi.number().min(0),

    fundUsageDetails: Joi.string()
        .trim()
        .max(2000)
}).min(1);
module.exports = {
    createEventSchema,
    updateEventSchema,
    updateEventFundsSchema
};
