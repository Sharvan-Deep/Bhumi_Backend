const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    createFeedbackSchema
} = require("../validators/FeedbackValidator");
const validate = require("../middleware/validate");

const {
    createFeedback,
    getAllFeedback,
    getFeedbackByEvent,
    getGeneralFeedback,
    getEventFeedbackSummary,
} = require("../controllers/feedbackController");

// GET
router.get("/", getAllFeedback);
router.get("/general", getGeneralFeedback);
router.get("/event/:id", getFeedbackByEvent);
router.get("/event/:id/summary", getEventFeedbackSummary);

// POST
router.post("/", protect, validate(createFeedbackSchema), createFeedback);

module.exports = router;