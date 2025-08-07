import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import { body, param } from 'express-validator';

export const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user || !req.user.isActive) return res.status(401).json({ message: "Invalid or inactive user" });
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

export const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin access required" });
  next();
};

// Wishlist validation middleware
export const validateAddToWishlist = [
    body('userId')
        .notEmpty()
        .withMessage('User ID is required'),
    body('productId')
        .notEmpty()
        .withMessage('Product ID is required')
];

export const validateGetWishlist = [
    param('userId')
        .notEmpty()
        .withMessage('User ID is required')
];

export const validateRemoveFromWishlist = [
    param('wishlistId')
        .notEmpty()
        .withMessage('Wishlist ID is required')
];