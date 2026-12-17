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