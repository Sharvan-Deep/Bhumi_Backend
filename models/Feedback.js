const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    default: null
  },

  overallRating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },

  organizationRating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },

  impactRating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },

  whatWentWell: {
    type: String,
    required: true
  },

  whatCouldBeImproved: {
    type: String,
    required: true
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Feedback = mongoose.model("Feedback", feedbackSchema);

module.exports = Feedback;