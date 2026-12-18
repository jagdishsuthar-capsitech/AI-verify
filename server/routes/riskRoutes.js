import express from "express";

import { calculateRisk } from "../controllers/riskController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/:applicationId/calculate", protect, calculateRisk);

export default router;
