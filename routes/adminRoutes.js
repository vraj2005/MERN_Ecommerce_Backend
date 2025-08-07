// routes/adminRoutes.js
import express from "express";
import {
  getDashboardStats,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
  createProduct,
  getAllProducts,
  updateProduct,
  deleteProduct,
  createCategory,
  getAllCategories,
  updateCategory,
  deleteCategory,
  getAllReviews,
  deleteReview,
  getAllWishlists,
  deleteWishlist,
} from "../controllers/adminController.js";
import { protect, isAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Categories (Support bulk POST)
router.route("/categories")
  .post(protect, isAdmin, async (req, res, next) => {
    try {
      console.log("Received POST /api/admin/categories:", req.body);
      const data = Array.isArray(req.body) ? req.body : [req.body];
      await createCategory(req, res, data);
    } catch (error) {
      next(error);
    }
  })
  .get(protect, isAdmin, getAllCategories);

router.get("/dashboard", protect, isAdmin, getDashboardStats);
router.get("/users", protect, isAdmin, getAllUsers);
router.put("/users/:id", protect, isAdmin, updateUser);
router.delete("/users/:id", protect, isAdmin, deleteUser);
router.get("/orders", protect, isAdmin, getAllOrders);
router.put("/orders/:id/status", protect, isAdmin, updateOrderStatus);
router.delete("/orders/:id", protect, isAdmin, deleteOrder);
router.post("/products", protect, isAdmin, createProduct);
router.get("/products", protect, isAdmin, getAllProducts);
router.put("/products/:id", protect, isAdmin, updateProduct);
router.delete("/products/:id", protect, isAdmin, deleteProduct);
router.put("/categories/:id", protect, isAdmin, updateCategory);
router.delete("/categories/:id", protect, isAdmin, deleteCategory);
router.get("/reviews", protect, isAdmin, getAllReviews);
router.delete("/reviews/:id", protect, isAdmin, deleteReview);
router.get('/wishlists', protect, isAdmin, getAllWishlists);
router.delete('/wishlist/:id', protect, isAdmin, deleteWishlist);

export default router;
