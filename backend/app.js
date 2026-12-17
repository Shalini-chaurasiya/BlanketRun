import "dotenv/config";

import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";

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


// ================= INVALID ROUTE =================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

export default app;