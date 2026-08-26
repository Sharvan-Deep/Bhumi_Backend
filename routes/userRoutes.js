const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/adminMiddleware");
const validate = require("../middleware/validate");
const {
    accountStatusSchema,
    roleSchema,
} = require("../validators/userValidator");
const {
    getAllUsers,
    updateUserStatus,
    updateUserRole,
} = require("../controllers/userController");

const router = express.Router();

router.get("/", protect, authorize("admin"), getAllUsers);
router.patch(
    "/:id/status",
    protect,
    authorize("admin"),
    validate(accountStatusSchema),
    updateUserStatus
);
router.patch(
    "/:id/role",
    protect,
    authorize("admin"),
    validate(roleSchema),
    updateUserRole
);

module.exports = router;