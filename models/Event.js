const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
    eventName: {
        type: String,
        required: true,
        trim: true,
    },

    description: {
        type: String,
        required: true,
    },

    date: {
        type: Date,
        required: true,
    },

    location: {
        type: String,
        required: true,
    },

    status: {
        type: String,
        enum: ["upcoming", "ongoing", "completed", "cancelled"],
        default: "upcoming",
    },

    eventImage: {
        type: String,
        required: true,
    },

    eventImagePublicId: {
        type: String,
        default: null,
    },

    beneficiaries: {
        type: Number,
        required: true,
        min: 0,
    },

    requiredFunds: {
        type: Number,
        required: true,
        min: 0,
    },

    allocatedFunds: {
        type: Number,
        default: 0,
        min: 0,
    },

    fundsUsed: {
        type: Number,
        default: 0,
        min: 0,
    },

    fundUsageDetails: {
        type: String,
        default: "No funds have been used yet.",
    },

    volunteersEnabled: {
        type: Boolean,
        default: false,
    },

    volunteersNeeded: {
        type: Number,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: "volunteersNeeded must be an integer",
        },
        default: 0,
    },
});

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;