// controllers/donationController.js
const Event = require("../models/Event");
const Donation = require("../models/Donation");
const mongoose = require("mongoose");

// Create Donation
const createDonation = async (req, res) => {
    try {
        const { eventId, amount, paymentMethod, transactionId, isAnonymous } = req.body;

        if (eventId) {
            if (!mongoose.Types.ObjectId.isValid(eventId)) {
                return res.status(404).json({
                    success: false,
                    message: "Event not found",
                });
            }

            const event = await Event.findById(eventId).select("_id");

            if (!event) {
                return res.status(404).json({
                    success: false,
                    message: "Event not found",
                });
            }
        }

        const donation = await Donation.create({
            donorId: req.user.id,
            eventId: eventId || null,
            amount,
            paymentMethod,
            transactionId,
            isAnonymous,
            paymentStatus: "pending",
        });

        res.status(201).json({
            success: true,
            message: "Donation recorded successfully",
            donation,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Failed to record donation",
            error: error.message,
        });
    }
};

// Get All Donations
const getAllDonations = async (req, res) => {
    try {
        const donations = await Donation.find()
            .populate("donorId", "name email")
            .sort({ donationDate: -1 });

        res.status(200).json({
            success: true,
            count: donations.length,
            donations,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch donations",
            error: error.message,
        });
    }
};

// Get Donations of One User
const getUserDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            donorId: req.params.id,
        }).sort({ donationDate: -1 });

        res.status(200).json({
            success: true,
            count: donations.length,
            donations,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch user donations",
            error: error.message,
        });
    }
};
// Get Donation By ID
const getDonationById = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id)
            .populate("donorId", "name email");

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found",
            });
        }

        res.status(200).json({
            success: true,
            donation,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch donation",
            error: error.message,
        });
    }
};
const getTotalFundsReceived = async (req, res) => {
    try {
        const result = await Donation.aggregate([
            {
                $match: {
                    paymentStatus: "successful"
                }
            },
            {
                $group: {
                    _id: null,
                    totalFundsReceived: { $sum: "$amount" }
                }
            }
        ]);

        const totalFundsReceived =
            result.length > 0 ? result[0].totalFundsReceived : 0;

        return res.status(200).json({
            success: true,
            totalFundsReceived
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to calculate total funds received",
            error: error.message
        });
    }
};
const getMyDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            donorId: req.user.id
        })
            .populate("eventId", "eventName description date location status eventImage")
            .sort({ donationDate: -1 });

        return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch your donations",
            error: error.message
        });
    }
};
const getFundsSummary = async (req, res) => {
    try {
        const donationResult = await Donation.aggregate([
            {
                $match: {
                    paymentStatus: "successful"
                }
            },
            {
                $group: {
                    _id: null,
                    totalFundsReceived: { $sum: "$amount" }
                }
            }
        ]);

        const allocationResult = await Event.aggregate([
            {
                $group: {
                    _id: null,
                    totalAllocatedFunds: { $sum: "$allocatedFunds" },
                    totalFundsUsed: { $sum: "$fundsUsed" }
                }
            }
        ]);
        

        const totalFundsReceived =
    donationResult.length > 0
        ? donationResult[0].totalFundsReceived
        : 0;


const totalAllocatedFunds =
    allocationResult.length > 0
        ? allocationResult[0].totalAllocatedFunds
        : 0;

const totalFundsUsed =
    allocationResult.length > 0
        ? allocationResult[0].totalFundsUsed
        : 0;

const unallocatedFunds =
    totalFundsReceived - totalAllocatedFunds;

const totalRemainingAllocatedFunds =
    totalAllocatedFunds - totalFundsUsed;

        return res.status(200).json({
            success: true,
            totalFundsReceived,
            totalAllocatedFunds,
            totalFundsUsed,
            unallocatedFunds,
            totalRemainingAllocatedFunds
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch funds summary",
            error: error.message
        });
    }
};
const updateDonationStatus = async (req, res) => {
    try {
        const { paymentStatus } = req.body;

        const allowedStatuses = ["successful", "failed"];

        if (!allowedStatuses.includes(paymentStatus)) {
            return res.status(400).json({
                success: false,
                message: "Payment status must be successful or failed"
            });
        }

        const donation = await Donation.findByIdAndUpdate(
            req.params.id,
            { paymentStatus },
            {
                new: true,
                runValidators: true
            }
        );

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Donation payment status updated successfully",
            donation
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update donation payment status",
            error: error.message
        });
    }
};
const getPendingDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            paymentStatus: "pending"
        })
            .populate("donorId", "name email phone")
            .sort({ donationDate: -1 });

        return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch pending donations",
            error: error.message
        });
    }
};
const getSuceessfulDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            paymentStatus: "successful"
        })
            .populate("donorId", "name email phone")
            .sort({ donationDate: -1 });

        return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch successful donations",
            error: error.message
        });
    }
};
const getFailedDonations = async (req, res) => {
    try {
        const donations = await Donation.find({

            paymentStatus: "failed"
        })
            .populate("donorId", "name email phone")
            .sort({ donationDate: -1 });    
    return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch failed donations",
            error: error.message
        });
    }
};
module.exports = {
    createDonation,
    getAllDonations,
    getUserDonations,
    getDonationById,
    getTotalFundsReceived,
    getFundsSummary,
    getMyDonations,
    updateDonationStatus,
    getPendingDonations,
    getSuceessfulDonations,
    getFailedDonations
};
