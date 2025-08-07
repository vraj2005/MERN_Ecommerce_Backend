import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { validateAddToWishlist, validateGetWishlist, validateRemoveFromWishlist } from '../middleware/authMiddleware.js';

const router = express.Router();

// Import the Wishlist model
import Wishlist from "../models/wishlistModel.js";

// Add to wishlist
router.post("/add", protect, validateAddToWishlist, async (req, res) => {
    try {
        const { productId } = req.body;
        const userId = req.user._id;

        const wishlistItem = await Wishlist.create({
            userId,
            productId
        });

        res.status(201).json({
            success: true,
            wishlistItem
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get user's wishlist
router.get("/my", protect, validateGetWishlist, async (req, res) => {
    try {
        const wishlist = await Wishlist.find({ userId: req.user._id })
            .populate("productId");

        res.status(200).json({
            success: true,
            wishlist
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Remove from wishlist
router.delete("/remove/:wishlistId", protect, validateRemoveFromWishlist, async (req, res) => {
    try {
        const wishlistItem = await Wishlist.findById(req.params.wishlistId);

        if (!wishlistItem) {
            return res.status(404).json({
                success: false,
                message: "Wishlist item not found"
            });
        }

        // Check if the wishlist item belongs to the user
        if (wishlistItem.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to remove this item"
            });
        }

        await wishlistItem.deleteOne();

        res.status(200).json({
            success: true,
            message: "Item removed from wishlist"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router; 