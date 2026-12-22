import express from "express";

import {

    list,

    listOpen,
    deliveryPhone,

    save

} from "../controllers/requirementController.js";


import {

    protect,

    requireCompleteProfile,

    authorizeRoles

} from "../middleware/authMiddleware.js";


const router = express.Router();


// ================= AUTHENTICATION =================

router.use(protect);


// ================= PROFILE VERIFICATION =================

router.use(requireCompleteProfile);

// ================= OPEN REQUIREMENTS FOR CENTRES =================

router.get(

    "/open",

    authorizeRoles("collectionCentre"),

    listOpen
);


// ================= SHELTER AUTHORIZATION =================

router.use(
    authorizeRoles("shelter")
);


// ================= GET REQUIREMENTS =================

router.get(

    "/",

    list
);


// ================= CREATE REQUIREMENT =================

router.post(

    "/",

    save("create")
);


// ================= EDIT REQUIREMENT =================

router.patch(

    "/:id",

    save("edit")
);


// ================= CANCEL REQUIREMENT =================

router.patch(

    "/:id/cancel",

    save("cancel")
);


router.get("/:id/deliveries/:deliveryId/phone", deliveryPhone);

// ================= CONFIRM DELIVERY =================

router.post(

    "/:id/deliveries/:deliveryId/confirm",

    save("confirm")
);


// ================= EXPORT ROUTER =================

export default router;