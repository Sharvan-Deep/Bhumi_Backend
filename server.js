const express = require("express");
const dotenv = require("dotenv");
dotenv.config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const donationRoutes = require("./routes/donationRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const authRoutes = require("./routes/authRoutes");
const errorHandler = require("./middleware/errorMiddleware");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const eventRoutes = require("./routes/eventRoutes");
const volunteerRoutes = require("./routes/volunteerRoutes");
const userRoutes = require("./routes/userRoutes");
const impactRoutes = require("./routes/impactRoutes");



const swaggerSpec = require("./config/swagger");

const app = express();

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(cors({
    origin: [
        "http://localhost:5173"
    ],
    credentials: true
}));
app.use(express.json());

const requireConnectedDatabase = (req, res, next) => {
    if (mongoose.connection.readyState === 1) {
        return next();
    }

    return res.status(503).json({
        success: false,
        message: "Database is not connected. Check backend/.env MONGO_URI and MongoDB Atlas network access.",
    });
};

// Routes
app.use("/api/events", requireConnectedDatabase, eventRoutes);
app.use("/api/donations", requireConnectedDatabase, donationRoutes);
app.use("/api/feedback", requireConnectedDatabase, feedbackRoutes);
app.use("/api/auth", requireConnectedDatabase, authRoutes);
app.use("/api/volunteers", requireConnectedDatabase, volunteerRoutes);
app.use("/api/users", requireConnectedDatabase, userRoutes);
app.use("/api/impact", requireConnectedDatabase, impactRoutes);


app.get("/", (req, res) => {
    res.send("Bhumi Backend API is Running...");
});

app.get("/health", (req, res) => {
    const states = ["disconnected", "connected", "connecting", "disconnecting"];
    const databaseState = states[mongoose.connection.readyState] || "unknown";

    res.status(databaseState === "connected" ? 200 : 503).json({
        success: databaseState === "connected",
        database: databaseState,
    });
});

const PORT = process.env.PORT || 5000;
const REQUIRE_DB = process.env.REQUIRE_DB === "true" || process.env.NODE_ENV === "production";

const startServer = async () => {
    try {
        await connectDB();
    } catch (error) {
        if (REQUIRE_DB) {
            console.error(error.message);
            process.exit(1);
        }

        console.warn(error.message);
        console.warn("Starting server without MongoDB. API routes that need the database will return 503.");
    }

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

if (require.main === module) {
    startServer();
}
const adminRoutes = require("./routes/adminRoutes");
app.use("/api/admin", adminRoutes);
module.exports = app;

app.use(errorHandler);
