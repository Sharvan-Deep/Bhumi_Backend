const { v2: cloudinary } = require("cloudinary");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const uploadEventImage = (buffer) => new Promise((resolve, reject) => {
    const missingConfig = [
        ["CLOUDINARY_CLOUD_NAME", process.env.CLOUDINARY_CLOUD_NAME],
        ["CLOUDINARY_API_KEY", process.env.CLOUDINARY_API_KEY],
        ["CLOUDINARY_API_SECRET", process.env.CLOUDINARY_API_SECRET],
    ]
        .filter(([, value]) => !value || ["**********", "ADD_SECRET_FROM_CLOUDINARY"].includes(value))
        .map(([name]) => name);

    if (missingConfig.length > 0) {
        return reject(new Error(`Cloudinary is not configured. Missing: ${missingConfig.join(", ")}`));
    }

    const stream = cloudinary.uploader.upload_stream(
        {
            folder: "bhumi/events",
            resource_type: "image",
        },
        (error, result) => {
            if (error) return reject(error);
            return resolve({ url: result.secure_url, publicId: result.public_id });
        },
    );

    stream.end(buffer);
});

const deleteEventImage = async (publicId) => {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};

module.exports = { uploadEventImage, deleteEventImage };
