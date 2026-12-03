const express = require("express");
const router = express.Router();
const path = require("path");
const multer = require("multer");

const { UPLOADS_DIR } = require("../config/db");
const { createEmergencyCase, getCentres } = require("../controllers/caseController");

const ALLOWED_MIMES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (req, file, cb) => {
        const ext = ALLOWED_MIMES[file.mimetype] || ".jpg";
        const rand = Math.random().toString(36).slice(2, 8);
        cb(null, `case-${Date.now()}-${rand}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB max
    },
    fileFilter: (req, file, cb) => {
        if (!ALLOWED_MIMES[file.mimetype]) {
            return cb(new Error("Only JPEG, PNG, or WebP images are allowed."));
        }
        cb(null, true);
    }
});

function handleUpload(req, res, next) {
    upload.single("photo")(req, res, err => {
        if (err) {
            if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    error: "Snake photograph must be 5 MB or smaller."
                });
            }
            return res.status(400).json({
                error: err.message || "Invalid photograph upload."
            });
        }
        next();
    });
}

router.post("/", handleUpload, createEmergencyCase);
router.get("/centres", getCentres);

module.exports = router;
