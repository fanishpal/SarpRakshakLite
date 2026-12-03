function requireAdmin(req, res, next) {
    if (!req.session || !req.session.isAdmin) {
        return res.status(401).json({
            error: "Doctor/admin authorization required."
        });
    }
    next();
}

module.exports = { requireAdmin };
