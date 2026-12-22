import express from "express";

import {
    list,
    markRead,
    clearNotifications,
    removeNotification,
    markAllRead
} from "../controllers/notificationController.js";

import {
    protect,
    requireCompleteProfile
} from "../middleware/authMiddleware.js";


const router = express.Router();


// Every role has notifications. Controllers only ever use
// req.user.userId, so users can reach nobody's list but their own.

router.use(protect, requireCompleteProfile);


router.get("/", list);
router.delete("/", clearNotifications);
router.delete("/:id", removeNotification);

router.patch("/read-all", markAllRead);

router.patch("/:id/read", markRead);


export default router;
