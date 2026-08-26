const multer = require("multer");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype || !file.mimetype.startsWith("image/")) {
            return callback(new Error("Only image files are supported."));
        }

        return callback(null, true);
    },
});

const eventImageUpload = (req, res, next) => {
    upload.single("eventImage")(req, res, (error) => {
        if (!error) return next();

        if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Event image must be 5 MB or smaller.",
            });
        }

        return res.status(400).json({
            success: false,
            message: error.message || "Invalid event image upload.",
        });
    });
};

module.exports = eventImageUpload;
