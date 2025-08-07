import Review from "../models/reviewModel.js";
import Product from "../models/productModel.js";

export const createReview = async (req, res) => {
  const { productId, rating, comment } = req.body;
  if (!productId || !rating || rating < 1 || rating > 5) return res.status(400).json({ message: "Invalid input" });

  const product = await Product.findById(productId);
  if (!product || !product.isActive) return res.status(404).json({ message: "Product not found" });

  const existing = await Review.findOne({ productId, userId: req.user._id });
  if (existing) return res.status(400).json({ message: "Review already exists" });

  const review = new Review({ productId, userId: req.user._id, rating, comment });
  await review.save();

  const reviews = await Review.find({ productId });
  product.ratings.average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  product.ratings.count = reviews.length;
  await product.save();

  res.status(201).json(review);
};

export const getReviewsByProduct = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const reviews = await Review.find({ productId: req.params.productId })
    .populate("userId", "name")
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });
  const total = await Review.countDocuments({ productId: req.params.productId });
  res.status(200).json({ reviews, total, page: parseInt(page), pages: Math.ceil(total / limit) });
};

export const updateReview = async (req, res) => {
  const { rating, comment } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review || review.userId.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });
  if (rating && (rating < 1 || rating > 5)) return res.status(400).json({ message: "Invalid rating" });

  review.rating = rating || review.rating;
  review.comment = comment || review.comment;
  await review.save();

  const reviews = await Review.find({ productId: review.productId });
  const product = await Product.findById(review.productId);
  product.ratings.average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  product.ratings.count = reviews.length;
  await product.save();

  res.status(200).json(review);
};

export const deleteReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review || review.userId.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });

  await review.deleteOne();
  const reviews = await Review.find({ productId: review.productId });
  const product = await Product.findById(review.productId);
  product.ratings.average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  product.ratings.count = reviews.length;
  await product.save();

  res.status(200).json({ message: "Review deleted" });
};