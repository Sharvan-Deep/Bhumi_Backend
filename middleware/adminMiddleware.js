const authorize = (...roles) => {
    return (req, res, next) => {
        const userRole = req.user && req.user.role;

        if (!userRole || !roles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        return next();
    };
};

module.exports = {
    authorize
};