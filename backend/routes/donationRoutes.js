import express from "express";

import {

    getCentres,

    createDonation,

    getMyDonations,

    getDonationById,

    cancelDonation

} from "../controllers/donationController.js";


import {

    protect,

    authorizeRoles,

    requireCompleteProfile

} from "../middleware/authMiddleware.js";


const router = express.Router();


// ================= DONOR AUTHORIZATION =================

router.use(

    protect,

    requireCompleteProfile,

    authorizeRoles("donor")
);


// ================= GET COLLECTION CENTRES =================

router.get(
    "/centres",
    getCentres
);


// ================= GET MY DONATIONS =================

router.get(
    "/",
    getMyDonations
);


// ================= CREATE PHYSICAL DONATION =================

router.post(
    "/",
    createDonation
);


// ================= GET SINGLE DONATION =================

router.get(
    "/:donationId",
    getDonationById
);


// ================= CANCEL DONATION =================

router.patch(
    "/:donationId/cancel",
    cancelDonation
);


export default router;