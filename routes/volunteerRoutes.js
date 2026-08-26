const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
    registerForEvent,
    cancelRegistration,
    getMyRegistrations,
} = require("../controllers/volunteerController");

const router = express.Router();

router.get("/me", protect, getMyRegistrations);
router.post("/events/:eventId", protect, registerForEvent);
router.delete("/events/:eventId", protect, cancelRegistration);

module.exports = router;