import express from "express";

import {
    createNeed,
    getMyNeeds,
    getNeed,
    updateNeed
} from "../controllers/needController.js";

import {
    protect,
    authorizeRoles,
    requireCompleteProfile
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Every need route: logged in, shelter, profile complete
router.use(
    protect,
    authorizeRoles("shelter"),
    requireCompleteProfile
);

router.post("/", createNeed);

// Must come before "/:needId", or "mine" would be read as an id
router.get("/mine", getMyNeeds);

router.get("/:needId", getNeed);

router.patch("/:needId", updateNeed);

export default router;
