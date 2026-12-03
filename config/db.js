const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const UPLOADS_DIR = path.join(__dirname, "..", "uploads", "patient-photos");

const DEFAULTS = {
    "cases.json": { cases: [] },
    "centres.json": { centres: [] }
};

function ensureStorage() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });

    for (const [filename, fallback] of Object.entries(DEFAULTS)) {
        const filePath = path.join(DATA_DIR, filename);
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2) + "\n", "utf8");
        }
    }
}

function readJsonSafe(filename) {
    ensureStorage();
    const filePath = path.join(DATA_DIR, filename);
    const fallback = DEFAULTS[filename] || {};

    try {
        const raw = fs.readFileSync(filePath, "utf8");
        if (!raw || !raw.trim()) {
            return JSON.parse(JSON.stringify(fallback));
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== "object" || parsed === null) {
            return JSON.parse(JSON.stringify(fallback));
        }
        for (const key of Object.keys(fallback)) {
            if (!Array.isArray(parsed[key])) {
                parsed[key] = fallback[key];
            }
        }
        return parsed;
    } catch (err) {
        console.error(`[DB] Corrupted or unreadable ${filename}, recovering safely:`, err.message);
        const backupPath = path.join(DATA_DIR, `${filename}.corrupt-${Date.now()}.bak`);
        try {
            if (fs.existsSync(filePath)) {
                fs.copyFileSync(filePath, backupPath);
            }
        } catch (_) {}
        const recovered = JSON.parse(JSON.stringify(fallback));
        fs.writeFileSync(filePath, JSON.stringify(recovered, null, 2) + "\n", "utf8");
        return recovered;
    }
}

function writeJsonSafe(filename, data) {
    ensureStorage();
    const filePath = path.join(DATA_DIR, filename);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    const serialized = JSON.stringify(data, null, 2) + "\n";
    fs.writeFileSync(tmpPath, serialized, "utf8");
    fs.renameSync(tmpPath, filePath);
}

function generateNextCaseId(existingCases) {
    const year = new Date().getFullYear();
    const prefix = `SR-${year}-`;
    let maxSeq = 0;

    for (const c of existingCases || []) {
        if (c && typeof c.caseId === "string" && c.caseId.startsWith(prefix)) {
            const parts = c.caseId.split("-");
            const num = parseInt(parts[2], 10);
            if (!Number.isNaN(num) && num > maxSeq) {
                maxSeq = num;
            }
        }
    }

    const nextSeq = String(maxSeq + 1).padStart(4, "0");
    return `${prefix}${nextSeq}`;
}


module.exports = {
    DATA_DIR,
    UPLOADS_DIR,
    ensureStorage,
    readJsonSafe,
    writeJsonSafe,
    generateNextCaseId,
};
