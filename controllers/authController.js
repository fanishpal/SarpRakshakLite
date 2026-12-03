const bcrypt = require("bcryptjs");

function adminLogin(req, res) {
    const expectedUsername = process.env.ADMIN_USERNAME;
    const expectedPassword = process.env.ADMIN_PASSWORD;
    const expectedPasswordHash = process.env.ADMIN_PASSWORD_HASH;

    const inputUsername = typeof req.body.username === "string" ? req.body.username.trim() : "";
    const inputPassword = typeof req.body.password === "string" ? req.body.password : "";

    if (!expectedUsername || (!expectedPassword && !expectedPasswordHash)) {
        return res.status(503).json({
            error: "Doctor/admin credentials are not configured in environment variables."
        });
    }

    const userMatch = inputUsername === expectedUsername;
    let passMatch = false;

    if (expectedPasswordHash) {
        passMatch = bcrypt.compareSync(inputPassword, expectedPasswordHash);
    } else if (expectedPassword) {
        passMatch = inputPassword === expectedPassword;
    }

    if (!userMatch || !passMatch) {
        return res.status(401).json({
            error: "Invalid doctor/admin credentials."
        });
    }

    req.session.isAdmin = true;
    req.session.adminUser = inputUsername;

    return res.json({
        success: true,
        admin: {
            username: inputUsername
        }
    });
}

function adminStatus(req, res) {
    if (!req.session || !req.session.isAdmin) {
        return res.status(401).json({ error: "Not authenticated as admin" });
    }
    return res.json({
        authenticated: true,
        admin: {
            username: req.session.adminUser || process.env.ADMIN_USERNAME || "doctor"
        }
    });
}

function adminLogout(req, res) {
    if (req.session) {
        delete req.session.isAdmin;
        delete req.session.adminUser;
    }
    return res.json({
        success: true
    });
}

module.exports = {
    adminLogin,
    adminStatus,
    adminLogout
};
