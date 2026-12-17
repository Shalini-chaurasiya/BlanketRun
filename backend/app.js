import "dotenv/config";

import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import bundleRoutes from "./routes/bundleRoutes.js";
import needRoutes from "./routes/needRoutes.js";

const app = express();


// ================= ENV VALIDATION =================

if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
) {
    throw new Error("Please configure a secure JWT_SECRET");
}

if (!process.env.USERS_TABLE) {
    throw new Error("USERS_TABLE is missing");
}

if (!process.env.BUNDLES_TABLE) {
    throw new Error("BUNDLES_TABLE is missing");
}

if (!process.env.NEEDS_TABLE) {
    throw new Error("NEEDS_TABLE is missing");
}

if (
    !process.env.FRONTEND_URL ||
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASS
) {
    throw new Error(
        "FRONTEND_URL and SMTP_HOST, SMTP_USER, and SMTP_PASS are required"
    );
}

const smtpPort = Number(process.env.SMTP_PORT);
if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
    throw new Error("SMTP_PORT must be a valid port number");
}

try {
    new URL(process.env.FRONTEND_URL);
} catch {
    throw new Error("FRONTEND_URL must be an absolute URL");
}


// ================= MIDDLEWARE =================

app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
);

app.use(express.json({ limit: "100kb" }));


// ================= HEALTH CHECK =================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Blanket Run Backend is running"
    });
});


// ================= ROUTES =================

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);

app.use("/api/bundles", bundleRoutes);

app.use("/api/needs", needRoutes);


// ================= INVALID ROUTE =================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});


// ================= ERROR HANDLER =================

// Keeps errors thrown before a controller (bad JSON, body too large) in our JSON shape.
// Express only treats this as an error handler because it takes all four arguments.
app.use((error, req, res, next) => {

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Request body must be valid JSON"
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request body is too large"
        });
    }

    console.error("Unhandled error:", error.message);

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

export default app;