const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/adminMiddleware");
const {
    createEventSchema,
    updateEventSchema,
    updateEventFundsSchema
} = require("../validators/eventValidator");
const validate = require("../middleware/validate");
const eventImageUpload = require("../middleware/eventImageUpload");
const { getEventVolunteers } = require("../controllers/volunteerController");

const {
    getFeaturedEvents,
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    updateEventFunds,
    getEventDetails
} = require("../controllers/eventController");

// Public routes
router.get("/", getAllEvents);
router.get("/featured", getFeaturedEvents);
router.get("/:eventId/volunteers", protect, authorize("admin"), getEventVolunteers);
router.get("/:id/details", getEventDetails);
router.get("/:id", getEventById);

// Admin-only routes
router.post("/", protect, authorize("admin"), eventImageUpload, validate(createEventSchema), createEvent);
router.put("/:id", protect, authorize("admin"), eventImageUpload, validate(updateEventSchema), updateEvent);
router.put("/:id/funds", protect, authorize("admin"), validate(updateEventFundsSchema), updateEventFunds);
router.delete("/:id", protect, authorize("admin"), deleteEvent);

module.exports = router;