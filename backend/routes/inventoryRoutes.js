import express from "express";

import {

    getInventory,

    addInventory,

    scheduleDonation,

    receiveDonation,

    updateInventory,

    reservePickup,

    confirmHandover,

    cancelPickup,

    markDelivered,

    confirmPickupReturn

} from "../controllers/inventoryController.js";


import {

    protect,

    authorizeRoles,

    requireCompleteProfile

} from "../middleware/authMiddleware.js";


const router = express.Router();


// ================= AUTHORIZATION =================

// All inventory routes require authentication

router.use(protect);


// Only users with completed profiles

router.use(requireCompleteProfile);


// Only collection centres can access inventory

router.use(
    authorizeRoles("collectionCentre")
);


// ================= GET INVENTORY =================

router.get(
    "/",
    getInventory
);


// ================= DASHBOARD STATISTICS =================

router.get(
    "/stats",
    getInventory
);


// ================= ADD WALK-IN DONATION =================

router.post(
    "/",
    addInventory
);


// ================= SCHEDULE DONATION =================

router.post(
    "/expected",
    scheduleDonation
);


// ================= RECEIVE DONATION =================

router.post(
    "/expected/:id/receive",
    receiveDonation
);


// ================= RESERVE PICKUP =================

router.post(
    "/pickups",
    reservePickup
);


// ================= CONFIRM HANDOVER =================

router.post(
    "/pickups/:id/handover",
    confirmHandover
);

// ================= MARK SHELTER DELIVERY COMPLETE =================

router.post(
    "/pickups/:id/delivered",
    markDelivered
);


// ================= CANCEL PICKUP =================

router.post(
    "/pickups/:id/cancel",
    cancelPickup
);

// ================= CONFIRM VOLUNTEER RETURN =================

router.post(
    "/returns/:id/confirm",
    confirmPickupReturn
);


// ================= UPDATE INVENTORY =================

router.patch(
    "/:itemType",
    updateInventory
);


export default router;