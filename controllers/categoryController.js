import Category from "../models/categoryModel.js";

export const getCategories = async (req, res) => {
  const categories = await Category.find({ isActive: true }).populate("parentCategory", "name");
  res.status(200).json(categories);
};

export const getCategoryById = async (req, res) => {
  const category = await Category.findById(req.params.id).populate("parentCategory", "name");
  if (!category || !category.isActive) return res.status(404).json({ message: "Category not found" });
  res.status(200).json(category);
};