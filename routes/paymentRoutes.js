import express from "express";
import { createPayment, getPaymentById } from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createPayment);
router.get("/:id", protect, getPaymentById);

export default router;