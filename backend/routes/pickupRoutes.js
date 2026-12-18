import express from "express";

import {
    protect,
    requireCompleteProfile,
    authorizeRoles
} from "../middleware/authMiddleware.js";

import {
    list,
    change,
    listAlternatives,
    reassignExcess,
    requestReturn
} from "../controllers/pickupController.js";

const router = express.Router();


// ================= AUTHORIZATION =================

router.use(
    protect,
    requireCompleteProfile,
    authorizeRoles("volunteer")
);


// ================= GET PICKUPS =================

router.get("/", list);

// ================= FIND ALTERNATE SHELTER NEEDS =================

router.get(
    "/:requestId/:deliveryId/alternatives",
    listAlternatives
);


// ================= CLAIM PICKUP =================

router.post(
    "/:requestId/claim",
    change("claim")
);


// ================= CONFIRM COLLECTION =================

router.patch(
    "/:requestId/:deliveryId/collect",
    change("collect")
);


// ================= CONFIRM DELIVERY =================

router.patch(
    "/:requestId/:deliveryId/deliver",
    change("deliver")
);

// ================= REASSIGN EXCESS ITEMS =================

router.post(
    "/:requestId/:deliveryId/reassign",
    reassignExcess
);


// ================= CANCEL PICKUP =================

router.patch(
    "/:requestId/:deliveryId/cancel",
    change("cancel")
);


// ================= RETURN ITEMS =================

router.patch(
    "/:requestId/:deliveryId/return",
    requestReturn
);

export default router;