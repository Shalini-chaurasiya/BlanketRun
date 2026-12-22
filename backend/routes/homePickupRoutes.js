import express from "express";

import {
    protect,
    requireCompleteProfile,
    authorizeRoles
} from "../middleware/authMiddleware.js";

import {
    list,
    donorContact,
    change
} from "../controllers/homePickupController.js";

const router = express.Router();

router.use(
    protect,
    requireCompleteProfile,
    authorizeRoles("volunteer")
);

router.get("/", list);
router.get("/:donationId/donor-contact", donorContact);
router.post("/:donationId/claim", change("claim"));
router.patch("/:donationId/collect", change("collect"));
router.patch("/:donationId/deliver", change("deliver"));
router.patch("/:donationId/cancel", change("cancel"));

export default router;
