const express = require("express");
const router = express.Router();



const {
    registerUser,
    loginUser,
    getCurrentUser,
    updateUser
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const { registerSchema } = require("../validators/authValidator");
// Register User
router.post("/register", validate(registerSchema), registerUser);


// Login User
const { loginSchema } = require("../validators/authValidator");
router.post("/login", validate(loginSchema), loginUser);

// Get Current User
router.get("/me", protect, getCurrentUser);

// Update User
router.put("/me", protect, updateUser);

module.exports = router;