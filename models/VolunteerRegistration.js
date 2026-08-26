const mongoose = require("mongoose");

const volunteerRegistrationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
        required: true,
    },

    joinedAt: {
        type: Date,
        default: Date.now,
    },

    status: {
        type: String,
        enum: ["registered", "cancelled"],
        default: "registered",
    },
});

volunteerRegistrationSchema.index(
    { userId: 1, eventId: 1, status: 1 },
    { unique: true, partialFilterExpression: { status: "registered" } }
);

const VolunteerRegistration = mongoose.model(
    "VolunteerRegistration",
    volunteerRegistrationSchema
);

module.exports = VolunteerRegistration;