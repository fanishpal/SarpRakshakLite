const express = require("express");
const router = express.Router();
const {
    adminLogin,
    adminStatus,
    adminLogout
} = require("../controllers/authController");

// Only authorized Doctor/Admin authentication remains. Patient login is removed.
router.post("/admin-login", adminLogin);
router.get("/admin-me", adminStatus);
router.post("/admin-logout", adminLogout);

module.exports = router;
