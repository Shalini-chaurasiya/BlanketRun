import express from "express";

import {
    addBundle,
    getMyBundles
} from "../controllers/bundleController.js";

import {
    protect,
    authorizeRoles,
    requireCompleteProfile
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Every bundle route: logged in, collection centre, profile complete
router.use(
    protect,
    authorizeRoles("collectionCentre"),
    requireCompleteProfile
);

router.post("/", addBundle);

router.get("/mine", getMyBundles);

export default router;
