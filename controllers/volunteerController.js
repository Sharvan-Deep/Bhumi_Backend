const mongoose = require("mongoose");
const Event = require("../models/Event");
const User = require("../models/User");
const VolunteerRegistration = require("../models/VolunteerRegistration");

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

const getVolunteerCounts = async (eventId, volunteersNeeded) => {
    const volunteersJoined = await VolunteerRegistration.countDocuments({
        eventId,
        status: "registered",
    });

    return {
        volunteersNeeded,
        volunteersJoined,
        remainingSlots: Math.max(volunteersNeeded - volunteersJoined, 0),
    };
};

const registerForEvent = async (req, res) => {
    try {
        const { eventId } = req.params;

        if (!isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (!event.volunteersEnabled) {
            return res.status(400).json({
                success: false,
                message: "Volunteering is not enabled for this event",
            });
        }

        if (["completed", "cancelled"].includes(event.status)) {
            return res.status(400).json({
                success: false,
                message: "Volunteering is not available for completed or cancelled events",
            });
        }

        const existingRegistration = await VolunteerRegistration.findOne({
            userId: req.user.id,
            eventId,
            status: "registered",
        });

        if (existingRegistration) {
            return res.status(400).json({
                success: false,
                message: "You are already registered as a volunteer for this event",
            });
        }

        const counts = await getVolunteerCounts(eventId, event.volunteersNeeded);

        if (counts.volunteersJoined >= counts.volunteersNeeded) {
            return res.status(400).json({
                success: false,
                message: "Volunteer capacity is full for this event",
                ...counts,
            });
        }

        const registration = await VolunteerRegistration.create({
            userId: req.user.id,
            eventId,
        });

        return res.status(201).json({
            success: true,
            message: "Volunteer registration successful",
            registration,
            event: {
                id: event._id,
                eventName: event.eventName,
                date: event.date,
                location: event.location,
            },
            ...await getVolunteerCounts(eventId, event.volunteersNeeded),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "You are already registered as a volunteer for this event",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to register as a volunteer",
            error: error.message,
        });
    }
};

const cancelRegistration = async (req, res) => {
    try {
        const { eventId } = req.params;

        if (!isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const registration = await VolunteerRegistration.findOneAndUpdate(
            {
                userId: req.user.id,
                eventId,
                status: "registered",
            },
            { status: "cancelled" },
            { new: true }
        );

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: "Active volunteer registration not found",
            });
        }

        const event = await Event.findById(eventId).select(
            "_id eventName date location volunteersNeeded"
        );
        const counts = await getVolunteerCounts(
            eventId,
            event ? event.volunteersNeeded : 0
        );

        return res.status(200).json({
            success: true,
            message: "Volunteer registration cancelled",
            registration,
            ...counts,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to cancel volunteer registration",
            error: error.message,
        });
    }
};

const getMyRegistrations = async (req, res) => {
    try {
        const registrations = await VolunteerRegistration.find({
            userId: req.user.id,
        })
            .populate("eventId", "eventName date location status")
            .sort({ joinedAt: -1 });

        return res.status(200).json({
            success: true,
            count: registrations.length,
            registrations,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch volunteer registrations",
            error: error.message,
        });
    }
};

const getEventVolunteers = async (req, res) => {
    try {
        const { eventId } = req.params;

        if (!isValidObjectId(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const event = await Event.findById(eventId).select(
            "_id eventName date location status volunteersEnabled volunteersNeeded"
        );

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        const registrations = await VolunteerRegistration.find({ eventId })
            .populate("userId", "name email phone")
            .sort({ joinedAt: -1 });
        const counts = await getVolunteerCounts(eventId, event.volunteersNeeded);

        return res.status(200).json({
            success: true,
            event,
            ...counts,
            volunteers: registrations.map((registration) => ({
                id: registration._id,
                name: registration.userId && registration.userId.name,
                email: registration.userId && registration.userId.email,
                phone: registration.userId && registration.userId.phone,
                joinedAt: registration.joinedAt,
                status: registration.status,
            })),
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch event volunteers",
            error: error.message,
        });
    }
};

module.exports = {
    registerForEvent,
    cancelRegistration,
    getMyRegistrations,
    getEventVolunteers,
    getVolunteerCounts,
};