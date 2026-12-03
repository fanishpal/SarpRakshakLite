require("dotenv").config();

const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const path = require("path");

const { ensureStorage } = require("./config/db");
const authRoutes = require("./routes/auth");
const caseRoutes = require("./routes/cases");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = process.env.PORT || 3000;

ensureStorage();

app.use(helmet({
    contentSecurityPolicy: false
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(session({
    name: "sarprakshak.sid",
    secret: process.env.SESSION_SECRET || "development-secret-change-this-in-env",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 2 * 60 * 60 * 1000
    }
}));

// Explicitly block any direct access attempts to private data or upload directories
app.use(["/data", "/uploads"], (req, res) => {
    return res.status(403).json({
        error: "Direct access to private storage is forbidden."
    });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/admin", adminRoutes);

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "running",
        application: "Sarp-Rakshak Lite",
        timestamp: new Date().toISOString()
    });
});

// Static public assets only
app.use(express.static(path.join(__dirname, "public")));

app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, req, res, next) => {
    console.error("[Server Error]", err.message);
    res.status(500).json({
        error: "An internal server error occurred. Please try again."
    });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Sarp-Rakshak Lite running at http://localhost:${PORT}`);
    });
}

module.exports = app;
