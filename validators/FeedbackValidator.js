const Joi =require("joi");

const createFeedbackSchema = Joi.object({
    eventId: Joi.string()
        .hex()
        .length(24)
        .optional(),

    overallRating: Joi.number()
        .integer()
        .min(1)
        .max(5)
        .required(),

    organizationRating: Joi.number()
        .integer()
        .min(1)
        .max(5)
        .required(),

    impactRating: Joi.number()
        .integer()
        .min(1)
        .max(5)
        .required(),

    whatWentWell: Joi.string()
        .trim()
        .min(2)
        .max(1000)
        .required(),

    whatCouldBeImproved: Joi.string()
        .trim()
        .min(2)
        .max(1000)
        .required()
});

module.exports = {
    createFeedbackSchema
};

