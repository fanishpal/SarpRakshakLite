const fs = require("fs");
const path = require("path");
const {
    readJsonSafe,
    writeJsonSafe,
    generateNextCaseId
} = require("../config/db");

const ALLOWED_SNAKE_REFERENCES = [
    "Indian Cobra",
    "Common Krait",
    "Russell's Viper",
    "Saw-scaled Viper",
    "Unknown / Not Identified",
    "Unknown Snake",
    "Indian Cobra (reference only)",
    "Common Krait (reference only)",
    "Russell's Viper (reference only)",
    "Saw-scaled Viper (reference only)"
];

function createEmergencyCase(req, res) {
    const body = req.body || {};
    const biteDate = typeof body.biteDate === "string" ? body.biteDate.trim() : "";
    const biteTime = typeof body.biteTime === "string" ? body.biteTime.trim() : "";
    const snakeReference = typeof body.snakeReference === "string" ? body.snakeReference.trim() : "";

    if (!biteDate || !biteTime || !snakeReference) {
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({
            error: "Please provide incident date, approximate bite time, and snake reference selection."
        });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(biteDate)) {
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({
            error: "Incident date must be a valid YYYY-MM-DD date."
        });
    }

    if (!ALLOWED_SNAKE_REFERENCES.includes(snakeReference)) {
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({
            error: "Invalid snake reference selection."
        });
    }

    let latitude = null;
    let longitude = null;

    if (body.latitude !== undefined && body.latitude !== null && String(body.latitude).trim() !== "") {
        const latNum = Number(body.latitude);
        if (!Number.isFinite(latNum) || Math.abs(latNum) > 90) {
            if (req.file && req.file.path && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({
                error: "Latitude must be a valid number between -90 and 90."
            });
        }
        latitude = latNum;
    }

    if (body.longitude !== undefined && body.longitude !== null && String(body.longitude).trim() !== "") {
        const lngNum = Number(body.longitude);
        if (!Number.isFinite(lngNum) || Math.abs(lngNum) > 180) {
            if (req.file && req.file.path && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({
                error: "Longitude must be a valid number between -180 and 180."
            });
        }
        longitude = lngNum;
    }

    let dangerSigns = [];
    if (Array.isArray(body.dangerSigns)) {
        dangerSigns = body.dangerSigns.map(s => String(s).trim()).filter(Boolean);
    } else if (typeof body.dangerSigns === "string" && body.dangerSigns.trim() !== "") {
        try {
            const parsed = JSON.parse(body.dangerSigns);
            dangerSigns = Array.isArray(parsed)
                ? parsed.map(s => String(s).trim()).filter(Boolean)
                : [body.dangerSigns.trim()];
        } catch (_) {
            dangerSigns = [body.dangerSigns.trim()];
        }
    }

    const patientName = typeof body.patientName === "string" ? body.patientName.trim() : "";
    const rawMobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
    const patientMobile = rawMobile.replace(/[^\d]/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");

    if (patientName.length < 2 || patientName.length > 80) {
        if (req.file && req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: "Please enter a valid patient name (2 to 80 characters)." });
    }
    if (!/^[6-9]\d{9}$/.test(patientMobile)) {
        if (req.file && req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9." });
    }

    let patientAge = null;
    if (body.age !== undefined && body.age !== null && String(body.age).trim() !== "") {
        const numAge = Number(body.age);
        if (!Number.isInteger(numAge) || numAge < 0 || numAge > 120) {
            if (req.file && req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: "Age must be a whole number between 0 and 120." });
        }
        patientAge = numAge;
    }

    const db = readJsonSafe("cases.json");
    const caseId = generateNextCaseId(db.cases);
    const nowIso = new Date().toISOString();
    const uploadedFilename = req.file ? path.basename(req.file.filename) : null;

    const symptomNotes = typeof body.symptomNotes === "string" ? body.symptomNotes.trim() : "";
    const additionalNotes = typeof body.additionalNotes === "string" ? body.additionalNotes.trim() : "";
    const combinedNotes = [
        additionalNotes,
        symptomNotes ? `Symptom notes: ${symptomNotes}` : ""
    ].filter(Boolean).join(" | ");

    const newCase = {
        caseId,
        patientId: null,
        submissionType: "public-no-login",
        patientName,
        mobile: patientMobile,
        age: patientAge,
        biteDate,
        biteTime,
        bodyLocation: typeof body.bodyLocation === "string" ? body.bodyLocation.trim() : "",
        snakeReference,
        uploadedPhoto: uploadedFilename,
        photo: uploadedFilename,
        location: {
            latitude,
            longitude,
            address: typeof body.address === "string" ? body.address.trim() : ""
        },
        dangerSigns,
        symptomNotes,
        additionalNotes: combinedNotes || additionalNotes || "",
        createdAt: nowIso,
        status: "Submitted"
    };

    db.cases.push(newCase);
    writeJsonSafe("cases.json", db);

    return res.status(201).json({
        success: true,
        case: newCase
    });
}

function getCentres(req, res) {
    const db = readJsonSafe("centres.json");
    return res.json(db);
}

module.exports = {
    createEmergencyCase,
    getCentres
};
