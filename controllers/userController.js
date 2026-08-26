const mongoose = require("mongoose");
const User = require("../models/User");

const getAllUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("_id name age phone email role accountStatus")
            .sort({ _id: -1 });

        return res.status(200).json({
            success: true,
            count: users.length,
            users,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch users",
            error: error.message,
        });
    }
};

const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        if (id === String(req.user.id) && req.body.accountStatus === "blocked") {
            return res.status(400).json({
                success: false,
                message: "You cannot block your own account",
            });
        }

        const user = await User.findByIdAndUpdate(
            id,
            { accountStatus: req.body.accountStatus },
            { new: true, runValidators: true }
        ).select("_id name age phone email role accountStatus");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: `User account ${user.accountStatus}`,
            user,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Failed to update user account status",
            error: error.message,
        });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        if (id === String(req.user.id) && role === "user") {
            const adminCount = await User.countDocuments({ role: "admin" });

            if (adminCount <= 1) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot remove the last admin account",
                });
            }
        }

        const user = await User.findByIdAndUpdate(
            id,
            { role },
            { new: true, runValidators: true }
        ).select("_id name age phone email role accountStatus");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "User role updated successfully",
            user,
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Failed to update user role",
            error: error.message,
        });
    }
};

module.exports = {
    getAllUsers,
    updateUserStatus,
    updateUserRole,
};