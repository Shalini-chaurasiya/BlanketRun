import express from "express";

import {
    selectRole,
    completeProfile
} from "../controllers/userController.js";

import {
    protect
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.patch("/role", protect, selectRole);

router.patch("/profile", protect, completeProfile);

export default router;