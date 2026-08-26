const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/adminMiddleware");
const {
    getImpactOverview,
    getImpactEvents,
    getImpactTrends,
    getImpactTransparency,
    getMyImpact,
    getAdminInsights,
} = require("../controllers/impactController");

const router = express.Router();

router.get("/overview", getImpactOverview);
router.get("/events", getImpactEvents);
router.get("/trends", getImpactTrends);
router.get("/transparency", getImpactTransparency);
router.get("/my-impact", protect, getMyImpact);
router.get("/admin/insights", protect, authorize("admin"), getAdminInsights);

module.exports = router;