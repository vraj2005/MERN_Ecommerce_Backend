import Product from "../models/productModel.js";

export const getProducts = async (req, res) => {
  const { category, type, minPrice, maxPrice, brand, search, featured, page = 1, limit = 10 } = req.query;
  const filter = { isActive: true };
  if (category) filter.category = category;
  if (type) filter.type = type;
  if (brand) filter.brand = brand;
  if (minPrice || maxPrice) filter.price = {};
  if (minPrice) filter.price.$gte = Number(minPrice);
  if (maxPrice) filter.price.$lte = Number(maxPrice);
  if (search) filter.name = { $regex: search, $options: "i" };
  if (featured) filter.isFeatured = true;

  const products = await Product.find(filter)
    .populate("category", "name")
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });
  const total = await Product.countDocuments(filter);
  res.status(200).json({ products, total, page: parseInt(page), pages: Math.ceil(total / limit) });
};

export const getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id).populate("category", "name");
  if (!product || !product.isActive) return res.status(404).json({ message: "Product not found" });
  res.status(200).json(product);
};