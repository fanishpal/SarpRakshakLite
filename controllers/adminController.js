const fs = require("fs");
const path = require("path");
const { UPLOADS_DIR, readJsonSafe, writeJsonSafe } = require("../config/db");

const ALLOWED_STATUSES = [
    "Submitted",
    "Under Review",
    "Reviewed",
    "Closed"
];

function listCases(req, res) {
    const db = readJsonSafe("cases.json");
    const queryText = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const statusFilter = typeof req.query.status === "string" ? req.query.status.trim() : "";

    let filtered = db.cases.slice().reverse();

    if (statusFilter && statusFilter !== "All") {
        filtered = filtered.filter(c => c.status === statusFilter);
    }

    if (queryText) {
        filtered = filtered.filter(c => {
            const caseId = String(c.caseId || "").toLowerCase();
            const mobile = String(c.mobile || (c.patient && c.patient.mobile) || "").toLowerCase();
            const pName = String(c.patientName || (c.patient && c.patient.name) || "").toLowerCase();
            return caseId.includes(queryText) || mobile.includes(queryText) || pName.includes(queryText);
        });
    }

    return res.json({
        cases: filtered
    });
}

function updateCaseStatus(req, res) {
    const nextStatus = typeof req.body.status === "string" ? req.body.status.trim() : "";

    if (!ALLOWED_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
            error: "Invalid status. Allowed values: Submitted, Under Review, Reviewed, Closed."
        });
    }

    const db = readJsonSafe("cases.json");
    const target = db.cases.find(c => c.caseId === req.params.id);

    if (!target) {
        return res.status(404).json({
            error: "Case not found."
        });
    }

    target.status = nextStatus;
    target.updatedAt = new Date().toISOString();

    writeJsonSafe("cases.json", db);

    return res.json({
        success: true,
        case: target
    });
}

function getAuthenticatedPhoto(req, res) {
    const rawName = typeof req.params.filename === "string" ? req.params.filename : "";
    const safeName = path.basename(rawName);

    if (!safeName || safeName !== rawName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
        return res.status(400).json({
            error: "Invalid photograph filename."
        });
    }

    const resolvedBase = path.resolve(UPLOADS_DIR);
    const targetPath = path.resolve(UPLOADS_DIR, safeName);

    if (!targetPath.startsWith(resolvedBase + path.sep) || !fs.existsSync(targetPath)) {
        return res.status(404).json({
            error: "Photograph not found."
        });
    }

    return res.sendFile(targetPath);
}

module.exports = {
    listCases,
    updateCaseStatus,
    getAuthenticatedPhoto
};
