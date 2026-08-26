const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");

const {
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
} = require("../controllers/donationController");
const { authorize } = require("../middleware/adminMiddleware");

// GET
router.get("/", getAllDonations);
router.get("/user/:id", getUserDonations);
router.get("/me", protect, getMyDonations);

const { createDonationSchema } = require("../validators/donationValidator");
const validate = require("../middleware/validate");
router.post("/", protect, validate(createDonationSchema), createDonation);

router.get("/funds/total", getTotalFundsReceived);
router.get("/pending", protect,authorize("admin"),getPendingDonations);
router.get("/successful", protect,authorize("admin"),getSuceessfulDonations);
router.get("/failed", protect,authorize("admin"),getFailedDonations);
router.get("/:id", getDonationById);
router.get("/funds/summary", getFundsSummary);


// POST
router.post("/", protect, createDonation);
router.put("/:id/status", protect,authorize("admin"),updateDonationStatus);


module.exports = router;