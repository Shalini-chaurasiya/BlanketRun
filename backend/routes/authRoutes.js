import express from "express";
import { rateLimit } from "express-rate-limit";

import {
    register,
    login,
    getMe
} from "../controllers/authController.js";

import {
    forgotPassword,
    resetPassword
} from "../controllers/passwordController.js";

import {
    protect
} from "../middleware/authMiddleware.js";

const router = express.Router();


// ================= LOGIN LIMITER =================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    message: {
        success: false,
        message: "Too many login attempts. Try again after 15 minutes."
    }
});


// ================= FORGOT PASSWORD LIMITER =================

const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many requests. Try again after 15 minutes."
    }
});


// ================= RESET PASSWORD LIMITER =================

const resetPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many attempts. Please try again later."
    }
});


// ================= AUTH ROUTES =================

router.post("/register", register);

router.post("/login", loginLimiter, login);

router.get("/me", protect, getMe);

router.post(
    "/forgot-password",
    forgotPasswordLimiter,
    forgotPassword
);

router.post(
    "/reset-password",
    resetPasswordLimiter,
    resetPassword
);

export default router;