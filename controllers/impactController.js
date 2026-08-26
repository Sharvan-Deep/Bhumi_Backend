const Event = require("../models/Event");
const Donation = require("../models/Donation");
const Feedback = require("../models/Feedback");
const VolunteerRegistration = require("../models/VolunteerRegistration");

const getImpactOverview = async (req, res) => {
    try {
        const [eventResult, donationResult, successfulDonations, volunteerParticipation, feedbackResult] = await Promise.all([
            Event.aggregate([
                {
                    $group: {
                        _id: null,
                        totalEvents: { $sum: 1 },
                        totalBeneficiaries: { $sum: "$beneficiaries" },
                        totalAllocatedFunds: { $sum: "$allocatedFunds" },
                        totalFundsUsed: { $sum: "$fundsUsed" },
                    },
                },
            ]),
            Donation.aggregate([
                { $match: { paymentStatus: "successful" } },
                { $group: { _id: null, totalFundsReceived: { $sum: "$amount" } } },
            ]),
            Donation.countDocuments({ paymentStatus: "successful" }),
            VolunteerRegistration.countDocuments({ status: "registered" }),
            Feedback.aggregate([
                { $group: { _id: null, averageRating: { $avg: "$overallRating" }, totalFeedback: { $sum: 1 } } },
            ]),
        ]);

        const eventTotals = eventResult[0] || {};
        const totalFundsReceived = donationResult[0]?.totalFundsReceived || 0;
        const totalAllocatedFunds = eventTotals.totalAllocatedFunds || 0;
        const totalFundsUsed = eventTotals.totalFundsUsed || 0;

        return res.status(200).json({
            success: true,
            overview: {
                totalEvents: eventTotals.totalEvents || 0,
                totalBeneficiaries: eventTotals.totalBeneficiaries || 0,
                totalSuccessfulDonations: successfulDonations,
                totalVolunteers: volunteerParticipation,
                totalFeedback: feedbackResult[0]?.totalFeedback || 0,
                averageRating: feedbackResult[0]?.averageRating || 0,
                totalFundsReceived,
                totalAllocatedFunds,
                totalFundsUsed,
                unallocatedFunds: totalFundsReceived - totalAllocatedFunds,
                totalRemainingAllocatedFunds: totalAllocatedFunds - totalFundsUsed,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to fetch impact overview", error: error.message });
    }
};

const getImpactEvents = async (req, res) => {
    try {
        const events = await Event.aggregate([
            {
                $lookup: {
                    from: "volunteerregistrations",
                    let: { eventId: "$_id" },
                    pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$eventId", "$$eventId"] }, { $eq: ["$status", "registered"] }] } } }, { $count: "count" }],
                    as: "volunteerStats",
                },
            },
            {
                $lookup: {
                    from: "feedbacks",
                    let: { eventId: "$_id" },
                    pipeline: [{ $match: { $expr: { $eq: ["$eventId", "$$eventId"] } } }, { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: "$overallRating" } } }],
                    as: "feedbackStats",
                },
            },
            {
                $project: {
                    _id: 1,
                    eventName: 1,
                    date: 1,
                    location: 1,
                    status: 1,
                    beneficiaries: 1,
                    requiredFunds: 1,
                    allocatedFunds: 1,
                    fundsUsed: 1,
                    volunteersNeeded: 1,
                    volunteersJoined: { $ifNull: [{ $arrayElemAt: ["$volunteerStats.count", 0] }, 0] },
                    feedbackCount: { $ifNull: [{ $arrayElemAt: ["$feedbackStats.count", 0] }, 0] },
                    averageRating: { $ifNull: [{ $arrayElemAt: ["$feedbackStats.averageRating", 0] }, 0] },
                },
            },
        ]);

        // Internal comparison aid only: reach, deployed funds, participation, feedback and completion.
        // It is not a scientifically validated social-impact measurement.
        const maxBeneficiaries = Math.max(...events.map((event) => event.beneficiaries || 0), 0);
        const maxFundsUsed = Math.max(...events.map((event) => event.fundsUsed || 0), 0);
        const maxVolunteers = Math.max(...events.map((event) => event.volunteersJoined || 0), 0);
        const scoredEvents = events.map((event) => ({
            ...event,
            impactScore: calculateImpactScore(event, { maxBeneficiaries, maxFundsUsed, maxVolunteers }),
        })).sort((first, second) => second.impactScore - first.impactScore);

        return res.status(200).json({ success: true, events: scoredEvents });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to fetch event impact data", error: error.message });
    }
};

const getImpactTrends = async (req, res) => {
    try {
        const months = parseMonths(req.query.months);
        const since = months ? new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - months + 1, 1)) : null;
        const dateFilter = since ? { $gte: since } : {};
        const [donations, events, volunteers, feedback] = await Promise.all([
            Donation.aggregate([
                { $match: { paymentStatus: "successful", donationDate: dateFilter } },
                { $group: { _id: monthGroup("$donationDate"), fundsReceived: { $sum: "$amount" }, successfulDonations: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
            Event.aggregate([
                { $match: { date: dateFilter } },
                { $group: { _id: monthGroup("$date"), events: { $sum: 1 }, beneficiaries: { $sum: "$beneficiaries" }, fundsUsed: { $sum: "$fundsUsed" } } },
                { $sort: { _id: 1 } },
            ]),
            VolunteerRegistration.aggregate([
                { $match: { status: "registered", joinedAt: dateFilter } },
                { $group: { _id: monthGroup("$joinedAt"), volunteers: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
            Feedback.aggregate([
                { $match: { createdAt: dateFilter } },
                { $group: { _id: monthGroup("$createdAt"), averageRating: { $avg: "$overallRating" }, feedbackCount: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]),
        ]);

        const trendByMonth = new Map();
        for (const row of [...donations, ...events, ...volunteers, ...feedback]) {
            const current = trendByMonth.get(row._id) || { month: row._id };
            Object.assign(current, row);
            trendByMonth.set(row._id, current);
        }

        return res.status(200).json({ success: true, months: months || "all", trends: [...trendByMonth.values()].sort((first, second) => first.month.localeCompare(second.month)) });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to fetch impact trends", error: error.message });
    }
};

const getImpactTransparency = async (req, res) => {
    const response = await getImpactOverviewData();
    if (response.error) return res.status(500).json({ success: false, message: "Failed to fetch transparency data", error: response.error.message });
    return res.status(200).json({ success: true, transparency: response.overview });
};

const getMyImpact = async (req, res) => {
    try {
        const donations = await Donation.find({
            donorId: req.user.id,
            paymentStatus: "successful",
            eventId: { $ne: null },
        })
            .populate("eventId", "eventName date location status beneficiaries allocatedFunds fundsUsed")
            .sort({ donationDate: -1 });

        const eventIds = donations.map((donation) => donation.eventId?._id).filter(Boolean);
        const [feedback, volunteers] = await Promise.all([
            Feedback.aggregate([
                { $match: { eventId: { $in: eventIds } } },
                { $group: { _id: "$eventId", feedbackCount: { $sum: 1 }, averageRating: { $avg: "$overallRating" } } },
            ]),
            VolunteerRegistration.aggregate([
                { $match: { eventId: { $in: eventIds }, status: "registered" } },
                { $group: { _id: "$eventId", volunteersJoined: { $sum: 1 } } },
            ]),
        ]);

        const feedbackByEvent = new Map(feedback.map((item) => [String(item._id), item]));
        const volunteersByEvent = new Map(volunteers.map((item) => [String(item._id), item]));
        const impact = donations.map((donation) => {
            const event = donation.eventId;
            const eventKey = String(event._id);
            const eventFeedback = feedbackByEvent.get(eventKey) || {};
            const eventVolunteers = volunteersByEvent.get(eventKey) || {};
            return {
                donation: {
                    id: donation._id,
                    amount: donation.amount,
                    donationDate: donation.donationDate,
                },
                event,
                evidence: {
                    fundsAllocated: event.allocatedFunds || 0,
                    fundsUsed: event.fundsUsed || 0,
                    beneficiaries: event.beneficiaries || 0,
                    volunteersJoined: eventVolunteers.volunteersJoined || 0,
                    feedbackCount: eventFeedback.feedbackCount || 0,
                    averageRating: eventFeedback.averageRating || 0,
                },
            };
        });

        return res.status(200).json({ success: true, impact });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to fetch your impact", error: error.message });
    }
};

const getAdminInsights = async (req, res) => {
    try {
        const events = await buildEventImpactRows();
        const [donationResult, eventTotals, trends] = await Promise.all([
            Donation.aggregate([{ $match: { paymentStatus: "successful" } }, { $group: { _id: null, totalFundsReceived: { $sum: "$amount" } } }]),
            Event.aggregate([{ $group: { _id: null, totalEvents: { $sum: 1 }, totalBeneficiaries: { $sum: "$beneficiaries" }, totalAllocatedFunds: { $sum: "$allocatedFunds" }, totalFundsUsed: { $sum: "$fundsUsed" } } }]),
            getAdminTrendRows(),
        ]);

        const funding = eventTotals[0] || {};
        const totalFundsReceived = donationResult[0]?.totalFundsReceived || 0;
        const rankedEvents = events.filter((event) => event.status === "completed" || event.feedbackCount > 0 || event.fundsUsed > 0);
        const topImpactEvents = rankedEvents.sort(by("impactScore")).slice(0, 8);
        const highestBeneficiaryReach = [...events].sort(by("beneficiaries")).slice(0, 5);
        const highestVolunteerParticipation = [...events].sort(by("volunteersJoined")).slice(0, 5);
        const highestRatedEvents = [...events].filter((event) => event.feedbackCount > 0).sort(by("averageRating")).slice(0, 5);
        const fundingEfficiency = [...events].map((event) => ({ ...event, beneficiaryReachEfficiency: event.fundsUsed > 0 ? event.beneficiaries / event.fundsUsed : null })).sort((first, second) => (second.beneficiaryReachEfficiency || -1) - (first.beneficiaryReachEfficiency || -1)).slice(0, 8);
        const attention = events.flatMap((event) => getAttentionFlags(event));
        const insights = buildInsightMessages(events, topImpactEvents, highestBeneficiaryReach, highestVolunteerParticipation, highestRatedEvents);

        return res.status(200).json({
            success: true,
            insights: {
                topImpactEvents,
                highestBeneficiaryReach,
                highestVolunteerParticipation,
                highestRatedEvents,
                fundingEfficiency,
                attention,
                messages: insights,
                fundingOverview: {
                    totalFundsReceived,
                    totalAllocatedFunds: funding.totalAllocatedFunds || 0,
                    totalFundsUsed: funding.totalFundsUsed || 0,
                    unallocatedFunds: totalFundsReceived - (funding.totalAllocatedFunds || 0),
                    totalRemainingAllocatedFunds: (funding.totalAllocatedFunds || 0) - (funding.totalFundsUsed || 0),
                    totalEvents: funding.totalEvents || 0,
                    totalBeneficiaries: funding.totalBeneficiaries || 0,
                },
                trends,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to fetch administrative insights", error: error.message });
    }
};

async function buildEventImpactRows() {
    const events = await Event.aggregate([
        { $lookup: { from: "volunteerregistrations", let: { eventId: "$_id" }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$eventId", "$$eventId"] }, { $eq: ["$status", "registered"] }] } } }, { $count: "count" }], as: "volunteerStats" } },
        { $lookup: { from: "feedbacks", let: { eventId: "$_id" }, pipeline: [{ $match: { $expr: { $eq: ["$eventId", "$$eventId"] } } }, { $group: { _id: null, count: { $sum: 1 }, averageRating: { $avg: "$overallRating" } } }], as: "feedbackStats" } },
        { $project: { _id: 1, eventName: 1, date: 1, location: 1, status: 1, beneficiaries: 1, requiredFunds: 1, allocatedFunds: 1, fundsUsed: 1, volunteersEnabled: 1, volunteersNeeded: 1, volunteersJoined: { $ifNull: [{ $arrayElemAt: ["$volunteerStats.count", 0] }, 0] }, feedbackCount: { $ifNull: [{ $arrayElemAt: ["$feedbackStats.count", 0] }, 0] }, averageRating: { $ifNull: [{ $arrayElemAt: ["$feedbackStats.averageRating", 0] }, 0] } } },
    ]);
    const maxima = { maxBeneficiaries: Math.max(...events.map((event) => event.beneficiaries || 0), 0), maxFundsUsed: Math.max(...events.map((event) => event.fundsUsed || 0), 0), maxVolunteers: Math.max(...events.map((event) => event.volunteersJoined || 0), 0) };
    return events.map((event) => ({ ...event, impactScore: calculateImpactScore(event, maxima) }));
}

async function getAdminTrendRows() {
    const [donations, events, volunteers] = await Promise.all([
        Donation.aggregate([{ $match: { paymentStatus: "successful" } }, { $group: { _id: monthGroup("$donationDate"), fundsReceived: { $sum: "$amount" } } }, { $sort: { _id: 1 } }]),
        Event.aggregate([{ $group: { _id: monthGroup("$date"), events: { $sum: 1 }, beneficiaries: { $sum: "$beneficiaries" }, fundsUsed: { $sum: "$fundsUsed" } } }, { $sort: { _id: 1 } }]),
        VolunteerRegistration.aggregate([{ $match: { status: "registered" } }, { $group: { _id: monthGroup("$joinedAt"), volunteers: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    ]);
    const byMonth = new Map();
    for (const row of [...donations, ...events, ...volunteers]) byMonth.set(row._id, { ...(byMonth.get(row._id) || { month: row._id }), ...row });
    return [...byMonth.values()].sort((first, second) => first.month.localeCompare(second.month));
}

function getAttentionFlags(event) {
    const flags = [];
    if (event.status === "completed" && event.feedbackCount === 0) flags.push({ type: "low_feedback", eventId: event._id, eventName: event.eventName, message: `${event.eventName} is completed but has no feedback recorded.` });
    if (event.volunteersEnabled !== false && ["upcoming", "ongoing"].includes(event.status) && event.volunteersJoined === 0) flags.push({ type: "no_volunteers", eventId: event._id, eventName: event.eventName, message: `${event.eventName} has no registered volunteers while volunteer participation is enabled.` });
    if (event.allocatedFunds > 0 && event.fundsUsed / event.allocatedFunds < 0.25) flags.push({ type: "low_fund_usage", eventId: event._id, eventName: event.eventName, message: `${event.eventName} has used less than 25% of its allocated funds.` });
    if (event.volunteersNeeded > 0 && event.volunteersJoined / event.volunteersNeeded >= 0.8) flags.push({ type: "capacity_near", eventId: event._id, eventName: event.eventName, message: `${event.eventName} has reached at least 80% of its volunteer capacity.` });
    if (event.feedbackCount >= 3 && event.averageRating < 3) flags.push({ type: "low_rating", eventId: event._id, eventName: event.eventName, message: `${event.eventName} has an average rating below 3 from ${event.feedbackCount} feedback responses.` });
    return flags;
}

function buildInsightMessages(events, topImpactEvents, highestBeneficiaryReach, highestVolunteerParticipation, highestRatedEvents) {
    const messages = [];
    if (highestBeneficiaryReach[0]) messages.push({ type: "high_beneficiary_reach", eventId: highestBeneficiaryReach[0]._id, message: `${highestBeneficiaryReach[0].eventName} has the highest recorded beneficiary reach.` });
    if (highestVolunteerParticipation[0] && highestVolunteerParticipation[0].volunteersJoined > 0) messages.push({ type: "high_volunteer_participation", eventId: highestVolunteerParticipation[0]._id, message: `${highestVolunteerParticipation[0].eventName} has the most registered active volunteers.` });
    if (highestRatedEvents[0]) messages.push({ type: "high_rating", eventId: highestRatedEvents[0]._id, message: `${highestRatedEvents[0].eventName} has the highest rating among events with feedback.` });
    if (topImpactEvents[0]) messages.push({ type: "top_impact", eventId: topImpactEvents[0]._id, message: `${topImpactEvents[0].eventName} has the highest Bhumi Impact Score in the comparable event set.` });
    return messages;
}

function by(field) { return (first, second) => (second[field] || 0) - (first[field] || 0); }

async function getImpactOverviewData() {
    try {
        const [donationResult, allocationResult] = await Promise.all([
            Donation.aggregate([{ $match: { paymentStatus: "successful" } }, { $group: { _id: null, totalFundsReceived: { $sum: "$amount" } } }]),
            Event.aggregate([{ $group: { _id: null, totalEvents: { $sum: 1 }, totalBeneficiaries: { $sum: "$beneficiaries" }, totalAllocatedFunds: { $sum: "$allocatedFunds" }, totalFundsUsed: { $sum: "$fundsUsed" } } }]),
        ]);
        const donations = donationResult[0]?.totalFundsReceived || 0;
        const allocations = allocationResult[0] || {};
        return { overview: { totalEvents: allocations.totalEvents || 0, totalBeneficiaries: allocations.totalBeneficiaries || 0, totalFundsReceived: donations, totalAllocatedFunds: allocations.totalAllocatedFunds || 0, totalFundsUsed: allocations.totalFundsUsed || 0, unallocatedFunds: donations - (allocations.totalAllocatedFunds || 0), totalRemainingAllocatedFunds: (allocations.totalAllocatedFunds || 0) - (allocations.totalFundsUsed || 0) } };
    } catch (error) {
        return { error };
    }
}

function calculateImpactScore(event, maxima) {
    const reach = ratio(event.beneficiaries, maxima.maxBeneficiaries)
    const funds = ratio(event.fundsUsed, maxima.maxFundsUsed)
    const volunteers = ratio(event.volunteersJoined, maxima.maxVolunteers)
    const feedback = Math.min((event.averageRating || 0) / 5, 1) * 0.15
    const completion = event.status === "completed" ? 0.15 : 0
    return Math.round((reach * 0.35 + funds * 0.2 + volunteers * 0.15 + feedback + completion) * 100)
}

function ratio(value, maximum) { return maximum > 0 ? Math.min(Number(value || 0) / maximum, 1) : 0 }
function parseMonths(value) { if (!value || value === "all") return null; const months = Number(value); return [6, 12].includes(months) ? months : 6; }
function monthGroup(field) { return { $dateToString: { format: "%Y-%m", date: field } }; }

module.exports = { getImpactOverview, getImpactEvents, getImpactTrends, getImpactTransparency, getMyImpact, getAdminInsights };