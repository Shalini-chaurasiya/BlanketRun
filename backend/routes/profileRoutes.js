import express from "express";

import {
    completeProfile,
    getMyProfile,
    updateProfile
} from "../controllers/profileController.js";

import {
    protect,
    requireCompleteProfile
} from "../middleware/authMiddleware.js";


const router = express.Router();


// ================= COMPLETE PROFILE =================

router.patch(
    "/profile",
    protect,
    completeProfile
);


// ================= GET MY PROFILE =================

router.get(
    "/profile",
    protect,
    getMyProfile
);


// ================= UPDATE PROFILE =================

router.put(
    "/profile",
    protect,
    requireCompleteProfile,
    updateProfile
);


export default router;