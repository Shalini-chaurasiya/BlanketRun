import "dotenv/config";

import express from "express";
import cors from "cors";


// ================= IMPORT ROUTES =================

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";


const app = express();


// ================= ENV VALIDATION =================

// JWT Secret Validation

if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
) {
    throw new Error("Please configure a secure JWT_SECRET");
}


// DynamoDB Table Validation

if (!process.env.USERS_TABLE) {
    throw new Error("USERS_TABLE is missing");
}


// Frontend URL and SMTP Validation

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


// SMTP Port Validation

const smtpPort = Number(process.env.SMTP_PORT);

if (
    !Number.isInteger(smtpPort) ||
    smtpPort < 1 ||
    smtpPort > 65535
) {
    throw new Error("SMTP_PORT must be a valid port number");
}


// Frontend URL Validation

let frontendOrigin;

try {

    const frontendUrl = new URL(
        process.env.FRONTEND_URL.trim()
    );

    if (!["http:", "https:"].includes(frontendUrl.protocol)) {
        throw new Error();
    }

    frontendOrigin = frontendUrl.origin;

} catch {

    throw new Error(
        "FRONTEND_URL must be a valid HTTP or HTTPS URL"
    );
}


// ================= MIDDLEWARE =================

// CORS Configuration

app.use(
    cors({
        origin: frontendOrigin,

        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],

        allowedHeaders: [
            "Content-Type",
            "Authorization"
        ]
    })
);


// JSON Body Parser

app.use(
    express.json({
        limit: "100kb"
    })
);


// ================= HEALTH CHECK =================

app.get("/api/health", (req, res) => {

    return res.status(200).json({
        success: true,
        message: "Blanket Run Backend is running"
    });
});


// ================= AUTHENTICATION ROUTES =================

app.use("/api/auth", authRoutes);


// ================= PROFILE ROUTES =================

app.use("/api/users", profileRoutes);


// ================= USER ROUTES =================

app.use("/api/users", userRoutes);


// ================= INVALID ROUTE =================

app.use((req, res) => {

    return res.status(404).json({
        success: false,
        message: "Route not found"
    });
});


// ================= EXPORT APP =================

export default app;