const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema({
    donorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
        default: null,
    },

    amount: {
        type: Number,
        required: true,
        min: 1,
    },

    paymentStatus: {
        type: String,
        enum: ["pending", "successful", "failed"],
        default: "pending",
    },

    paymentMethod: {
        type: String,
        enum: ["UPI", "Card", "Net Banking", "Wallet"],
        default: "UPI",
    },

    transactionId: {
        type: String,
        default: null,
    },

    isAnonymous: {
        type: Boolean,
        default: false,
    },

    donationDate: {
        type: Date,
        default: Date.now,
    },
});

const Donation = mongoose.model("Donation", donationSchema);

module.exports = Donation;