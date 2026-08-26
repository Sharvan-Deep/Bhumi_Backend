const Joi = require("joi");

const createDonationSchema = Joi.object({
    eventId: Joi.string().hex().length(24),
    amount: Joi.number()
        .positive()
        .required(),
    paymentMethod: Joi.string(),
    transactionId: Joi.string(),
    isAnonymous: Joi.boolean()
});

module.exports = {
    createDonationSchema
};