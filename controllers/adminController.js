const User = require("../models/User");
const Event = require("../models/Event");
const Donation = require("../models/Donation");
const Feedback = require("../models/Feedback");

const getAdminDashboard = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [
            totalUsers,
            totalEvents,
            activeEvents,
            totalFeedback,
            donationResult,
            eventFundsResult,
            pendingDonations,
            successfulDonations,
            failedDonations,
            feedbackRatingResult
        ] = await Promise.all([
            User.countDocuments(),

            Event.countDocuments(),

            Event.countDocuments({
                date: { $gte: today }
            }),

            Feedback.countDocuments(),

            Donation.aggregate([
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
            ]),

            Event.aggregate([
                {
                    $group: {
                        _id: null,
                        totalAllocatedFunds: { $sum: "$allocatedFunds" },
                        totalFundsUsed: { $sum: "$fundsUsed" },
                        totalBeneficiaries: { $sum: "$beneficiaries" }
                    }
                }
            ]),

            Donation.countDocuments({ paymentStatus: "pending" }),

            Donation.countDocuments({ paymentStatus: "successful" }),

            Donation.countDocuments({ paymentStatus: "failed" }),

            Feedback.aggregate([
                {
                    $group: {
                        _id: null,
                        averageOverallRating: { $avg: "$overallRating" }
                    }
                }
            ])
        ]);

        const totalFundsReceived =
            donationResult.length > 0
                ? donationResult[0].totalFundsReceived
                : 0;

        const totalAllocatedFunds =
            eventFundsResult.length > 0
                ? eventFundsResult[0].totalAllocatedFunds
                : 0;

        const totalFundsUsed =
            eventFundsResult.length > 0
                ? eventFundsResult[0].totalFundsUsed
                : 0;

        const totalBeneficiaries =
            eventFundsResult.length > 0
                ? eventFundsResult[0].totalBeneficiaries
                : 0;

        const averageOverallRating =
            feedbackRatingResult.length > 0
                ? feedbackRatingResult[0].averageOverallRating
                : 0;

        const unallocatedFunds =
            totalFundsReceived - totalAllocatedFunds;

        const totalRemainingAllocatedFunds =
            totalAllocatedFunds - totalFundsUsed;

        

        return res.status(200).json({
            success: true,
            dashboard: {
                totalUsers,
                totalEvents,
                activeEvents,
                totalFeedback,

                totalFundsReceived,
                totalAllocatedFunds,
                totalFundsUsed,
                unallocatedFunds,
                totalRemainingAllocatedFunds,
                pendingDonations,
                successfulDonations,
                failedDonations,
                totalBeneficiaries,
                upcomingEvents: activeEvents,
                averageOverallRating
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch admin dashboard",
            error: error.message
        });
    }
};

module.exports = {
    getAdminDashboard
};