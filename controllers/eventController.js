const Event = require("../models/Event");

const Donation = require("../models/Donation");
const Feedback = require("../models/Feedback");
const VolunteerRegistration = require("../models/VolunteerRegistration");
const mongoose = require("mongoose");
const { uploadEventImage, deleteEventImage } = require("../config/cloudinary");
const getFeaturedEvents = async (req, res) => {
    try {
        // Get the limit from query parameter, default is 6
        let limit = parseInt(req.query.limit) || 6;

// Minimum = 1, Maximum = 10
if (limit < 1) limit = 1;
if (limit > 10) limit = 10;

        // Get today's date
        const today = new Date();

        // Find upcoming events
        const upcomingEvents = await Event.find({
            date: { $gte: today },
        })
            .sort({ date: 1 }) // Earliest upcoming event first
            .limit(limit);

        // If upcoming events exist, return them
        if (upcomingEvents.length > 0) {
            return res.status(200).json(upcomingEvents);
        }

        // Otherwise, return the most recent completed events
        const recentEvents = await Event.find({
            date: { $lt: today },
        })
            .sort({ date: -1 }) // Most recently completed first
            .limit(limit);

        return res.status(200).json(recentEvents);

    } catch (error) {
        console.error("Error fetching featured events:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch featured events",
            error: error.message,
        });
    }
};

const getAllEvents = async (req, res) => {
    try {
        let page = parseInt(req.query.page) || 1;
        let limit = parseInt(req.query.limit) || 10;

        // Validation
        if (page < 1) page = 1;
        if (limit < 1) limit = 1;
        if (limit > 20) limit = 20;

        const skip = (page - 1) * limit;

        const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const location = typeof req.query.location === "string" ? req.query.location.trim() : "";
        const filter = {};

        if (search) {
            const searchRegex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { eventName: searchRegex },
                { description: searchRegex },
            ];
        }

        if (location) {
            filter.location = new RegExp(escapeRegex(location), "i");
        }

        const totalEvents = await Event.countDocuments(filter);

        const events = await Event.find(filter)
            .sort({ date: 1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            page,
            limit,
            totalEvents,
            totalPages: Math.ceil(totalEvents / limit),
            events,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch events",
            error: error.message,
        });
    }
};
const getEventById = async (req, res) => {

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
        success: false,
        message: "Invalid event ID"
    });
}
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        const remainingFunds =
            event.allocatedFunds - event.fundsUsed;

        res.status(200).json({
            success: true,
            event: {
                ...event.toObject(),
                remainingFunds
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch event",
            error: error.message
        });
    }
};
const createEvent = async (req, res) => {
    try {
        const eventData = { ...req.body };

        if (req.file) {
            const uploadedImage = await uploadEventImage(req.file.buffer);
            eventData.eventImage = uploadedImage.url;
            eventData.eventImagePublicId = uploadedImage.publicId;
        }

        if (!eventData.eventImage) {
            return res.status(400).json({
                success: false,
                message: "An event image file or image URL is required.",
            });
        }

        const event = await Event.create(eventData);

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            event,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to create event",
            error: error.message,
        });
    }
};
const updateEvent = async (req, res) => {
    try {
        const existingEvent = await Event.findById(req.params.id);

        if (!existingEvent) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (req.body.requiredFunds !== undefined) {
            if (req.body.requiredFunds < existingEvent.allocatedFunds) {
                return res.status(400).json({
                    success: false,
                    message: "Required funds cannot be less than allocated funds",
                });
            }
        }

        const updateData = { ...req.body };

        if (req.file) {
            const uploadedImage = await uploadEventImage(req.file.buffer);
            updateData.eventImage = uploadedImage.url;
            updateData.eventImagePublicId = uploadedImage.publicId;
        }

        const event = await Event.findByIdAndUpdate(
            req.params.id,
            updateData,
            {
                new: true,
                runValidators: true,
            }
        );

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (req.file && existingEvent.eventImagePublicId) {
            try {
                await deleteEventImage(existingEvent.eventImagePublicId);
            } catch (cleanupError) {
                console.warn("Unable to remove replaced event image:", cleanupError.message);
            }
        }

        res.status(200).json({
            success: true,
            message: "Event updated successfully",
            event,
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to update event",
            error: error.message,
        });
    }
};
const deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Event deleted successfully",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete event",
            error: error.message,
        });
    }
};
const updateEventFunds = async (req, res) => {
    try {
        const { requiredFunds, allocatedFunds, fundsUsed, fundUsageDetails } = req.body;

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        // Keep existing values when a field is not provided
        const newRequiredFunds =
            requiredFunds !== undefined ? requiredFunds : event.requiredFunds;

        const newAllocatedFunds =
            allocatedFunds !== undefined ? allocatedFunds : event.allocatedFunds;

        const newFundsUsed =
            fundsUsed !== undefined ? fundsUsed : event.fundsUsed;

        const newFundUsageDetails =
            fundUsageDetails !== undefined
                ? fundUsageDetails
                : event.fundUsageDetails;

        // Basic validation
        if (newRequiredFunds < 0 || newAllocatedFunds < 0 || newFundsUsed < 0) {
            return res.status(400).json({
                success: false,
                message: "Fund values cannot be negative"
            });
        }

        // Allocated funds cannot exceed required funds
        if (newAllocatedFunds > newRequiredFunds) {
            return res.status(400).json({
                success: false,
                message: "Allocated funds cannot exceed required funds"
            });
        }

        // Used funds cannot exceed allocated funds
        if (newFundsUsed > newAllocatedFunds) {
            return res.status(400).json({
                success: false,
                message: "Funds used cannot exceed allocated funds"
            });
        }

        // Calculate total successful donations received by Bhumi
        const donationResult = await Donation.aggregate([
            {
                $match: {
                    paymentStatus: "successful"
                }
            },
            {
                $group: {
                    _id: null,
                    totalFundsReceived: {
                        $sum: "$amount"
                    }
                }
            }
        ]);

        const totalFundsReceived =
            donationResult.length > 0
                ? donationResult[0].totalFundsReceived
                : 0;

        // Calculate allocated funds across all events
        const allocationResult = await Event.aggregate([
            {
                $group: {
                    _id: null,
                    totalAllocatedFunds: {
                        $sum: "$allocatedFunds"
                    }
                }
            }
        ]);

        const totalAllocatedFunds =
            allocationResult.length > 0
                ? allocationResult[0].totalAllocatedFunds
                : 0;

        // Current event's old allocation is already included,
        // so add it back when checking the new allocation.
        const availableForThisEvent =
            totalFundsReceived -
            totalAllocatedFunds +
            event.allocatedFunds;

        if (newAllocatedFunds > availableForThisEvent) {
            return res.status(400).json({
                success: false,
                message: "Insufficient available Bhumi funds for this allocation"
            });
        }

        // Update event
        event.requiredFunds = newRequiredFunds;
        event.allocatedFunds = newAllocatedFunds;
        event.fundsUsed = newFundsUsed;
        event.fundUsageDetails = newFundUsageDetails;

        await event.save();

        return res.status(200).json({
            success: true,
            message: "Event funds updated successfully",
            event
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update event funds",
            error: error.message
        });
    }
};
const getEventDetails = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        const feedbackSummary = await Feedback.aggregate([
            {
                $match: {
                    eventId: new mongoose.Types.ObjectId(req.params.id)
                }
            },
            {
                $group: {
                    _id: null,
                    totalFeedback: { $sum: 1 },
                    averageOverallRating: { $avg: "$overallRating" },
                    averageOrganizationRating: { $avg: "$organizationRating" },
                    averageImpactRating: { $avg: "$impactRating" }
                }
            }
        ]);

        const recentFeedback = await Feedback.find({
            eventId: req.params.id
        })
            .populate("userId", "name")
            .sort({ createdAt: -1 })
            .limit(5);

        const volunteersEnabled = event.volunteersEnabled === true;
        const volunteersNeeded = volunteersEnabled ? event.volunteersNeeded : 0;
        const volunteersJoined = volunteersEnabled
            ? await VolunteerRegistration.countDocuments({
                eventId: event._id,
                status: "registered",
            })
            : 0;

        const summary = feedbackSummary.length > 0
            ? feedbackSummary[0]
            : {
                totalFeedback: 0,
                averageOverallRating: 0,
                averageOrganizationRating: 0,
                averageImpactRating: 0
            };

        return res.status(200).json({
            success: true,

            event: {
                ...event.toObject(),
                remainingFunds:
                    event.allocatedFunds - event.fundsUsed
            },

            ratings: {
                totalFeedback: summary.totalFeedback,
                averageOverallRating:
                    Number(summary.averageOverallRating.toFixed(1)),
                averageOrganizationRating:
                    Number(summary.averageOrganizationRating.toFixed(1)),
                averageImpactRating:
                    Number(summary.averageImpactRating.toFixed(1))
            },

            volunteering: {
                enabled: volunteersEnabled,
                volunteersNeeded,
                volunteersJoined,
                remainingSlots: Math.max(volunteersNeeded - volunteersJoined, 0),
            },

            recentFeedback
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch event details",
            error: error.message
        });
    }
};
module.exports = {
    getFeaturedEvents,
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    updateEventFunds,
    getEventDetails
};