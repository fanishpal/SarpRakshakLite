const express = require("express");
const router = express.Router();
const { requireAdmin } = require("../middleware/auth");
const {
    listCases,
    updateCaseStatus,
    getAuthenticatedPhoto
} = require("../controllers/adminController");

router.get("/cases", requireAdmin, listCases);
router.patch("/cases/:id", requireAdmin, updateCaseStatus);
router.get("/photos/:filename", requireAdmin, getAuthenticatedPhoto);

module.exports = router;
