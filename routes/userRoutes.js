import express from "express";
import { registerUser, loginUser, getProfile, updateProfile } from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import asyncHandler from "express-async-handler"; // For error handling

const router = express.Router();

// Register a new user
router.post("/register", registerUser);

// Login user and return token
router.post("/login", loginUser);

// Get current user's profile (existing)
router.get("/profile", protect, getProfile);

// Update current user's profile (existing)
router.put("/profile", protect, updateProfile);

// New endpoint: Get current user's data (simplified version of profile)
router.get(
  "/me",
  protect,
  asyncHandler(async (req, res) => {
    if (!req.user) {
      res.status(401);
      throw new Error("User not found");
    }
    res.json({
      id: req.user._id,
      name: req.user.name,
      // Add other fields if needed, e.g., email: req.user.email
    });
  })
);

export default router;