import express from "express";

import {

    protect,

    authorizeRoles,

    requireCompleteProfile

} from "../middleware/authMiddleware.js";


import {

    active,

    read,

    save,

    stop

} from "../controllers/trackingController.js";


const router = express.Router();


// ================= AUTHENTICATION =================

router.use(

    protect,

    requireCompleteProfile
);


// ================= GET ACTIVE JOURNEYS =================

router.get(

    "/active",

    authorizeRoles(
        "donor",
        "shelter",
        "volunteer"
    ),

    active
);


// ================= GET VOLUNTEER LIVE LOCATION =================

router.get(

    "/:trackingId",

    authorizeRoles(
        "donor",
        "shelter"
    ),

    read
);


// ================= VOLUNTEER ONLY ROUTES =================

router.use(

    authorizeRoles("volunteer")
);


// ================= START LOCATION SHARING =================

router.post(

    "/:trackingId/start",

    save(true)
);


// ================= UPDATE LIVE LOCATION =================

router.patch(

    "/:trackingId/location",

    save(false)
);


// ================= STOP LOCATION SHARING =================

router.patch(

    "/:trackingId/stop",

    stop
);


// ================= EXPORT ROUTER =================

export default router;