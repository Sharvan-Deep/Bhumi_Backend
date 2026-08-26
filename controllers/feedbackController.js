const Feedback = require("../models/Feedback");
const User = require("../models/User");
const Event = require("../models/Event");
const mongoose = require("mongoose");

// Create Feedback
const createFeedback = async (req, res) => {
    try {
        const feedback = await Feedback.create(req.body);

        res.status(201).json({
            success: true,
            message: "Feedback submitted successfully",
            feedback,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to submit feedback",
            error: error.message,
        });
    }
};

// Get All Feedback
const getAllFeedback = async (req, res) => {
    try {
        const feedback = await Feedback.find()
            .populate("userId", "name email")
            .populate("eventId", "eventName")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: feedback.length,
            feedback,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch feedback",
            error: error.message,
        });
    }
};

// Get Feedback for One Event
const getFeedbackByEvent = async (req, res) => {
    try {
        const feedback = await Feedback.find({
            eventId: req.params.id,
        })
            .populate("userId", "name")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: feedback.length,
            feedback,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch event feedback",
            error: error.message,
        });
    }
};

// Get General Feedback
const getGeneralFeedback = async (req, res) => {
    try {
        const feedback = await Feedback.find({
            eventId: null,
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: feedback.length,
            feedback,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch general feedback",
            error: error.message,
        });
    }
};
const getEventFeedbackSummary = async (req, res) => {
    try {
        const result = await Feedback.aggregate([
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

        if (result.length === 0) {
            return res.status(200).json({
                success: true,
                totalFeedback: 0,
                averageOverallRating: 0,
                averageOrganizationRating: 0,
                averageImpactRating: 0
            });
        }

        const summary = result[0];

        return res.status(200).json({
            success: true,
            totalFeedback: summary.totalFeedback,
            averageOverallRating: Number(summary.averageOverallRating.toFixed(1)),
            averageOrganizationRating: Number(summary.averageOrganizationRating.toFixed(1)),
            averageImpactRating: Number(summary.averageImpactRating.toFixed(1))
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch feedback summary",
            error: error.message
        });
    }
};

module.exports = {
    createFeedback,
    getAllFeedback,
    getFeedbackByEvent,
    getEventFeedbackSummary,
    getGeneralFeedback,
};