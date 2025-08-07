import User from "../models/userModel.js";
import Order from "../models/orderModel.js";
import Product from "../models/productModel.js";
import Category from "../models/categoryModel.js";
import Review from "../models/reviewModel.js";
import { subDays, startOfDay, endOfDay } from 'date-fns';
import Wishlist from "../models/wishlistModel.js";

export const getDashboardStats = async (req, res) => {
  try {
    const { timeRange } = req.query;
    let startDate;
    
    switch(timeRange) {
      case '7d': 
        startDate = subDays(new Date(), 7); 
        break;
      case '90d': 
        startDate = subDays(new Date(), 90); 
        break;
      case 'all': 
        startDate = new Date(0); 
        break;
      default: 
        startDate = subDays(new Date(), 30); // 30d
    }

    // User Stats (still using only active users for dashboard)
    const totalUsers = await User.countDocuments({ isActive: true });
    const newUsers = await User.countDocuments({ 
      isActive: true,
      createdAt: { $gte: startDate }
    });
    const activeUsers = await User.countDocuments({ 
      isActive: true,
      lastLogin: { $gte: startDate }
    });
    const prevUsers = await User.countDocuments({ 
      isActive: true,
      createdAt: { $gte: subDays(startDate, 30), $lte: startDate }
    });
    const userGrowth = prevUsers ? ((newUsers - prevUsers) / prevUsers * 100).toFixed(1) : 0;

    // Order Stats
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const completedOrders = await Order.countDocuments({ status: 'delivered' });
    const prevOrders = await Order.countDocuments({
      createdAt: { $gte: subDays(startDate, 30), $lte: startDate },
      status: 'delivered'
    });
    const currOrders = await Order.countDocuments({
      createdAt: { $gte: startDate },
      status: 'delivered'
    });
    const orderGrowth = prevOrders ? ((currOrders - prevOrders) / prevOrders * 100).toFixed(1) : 0;

    // Product Stats – include all products (no isActive filter)
    const totalProducts = await Product.countDocuments({});
    const outOfStockProducts = await Product.countDocuments({ stock: 0 });
    const lowStockProducts = await Product.countDocuments({ 
      stock: { $gt: 0, $lte: 10 }
    });

    // Category Stats (kept with isActive filter)
    const totalCategories = await Category.countDocuments({ isActive: true });
    const activeCategories = await Category.countDocuments({ 
      isActive: true,
      products: { $exists: true, $not: { $size: 0 } }
    });

    // Review Stats
    const totalReviews = await Review.countDocuments();
    const averageRating = await Review.aggregate([
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);
    const recentReviews = await Review.countDocuments({ 
      createdAt: { $gte: startDate }
    });

    // Sales Stats
    const totalSales = await Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const todaySales = await Order.aggregate([
      { 
        $match: { 
          status: 'delivered',
          createdAt: { $gte: startOfDay(new Date()), $lte: endOfDay(new Date()) }
        } 
      },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const monthlySalesData = await Order.aggregate([
      { $match: { status: 'delivered', createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          amount: { $sum: '$totalAmount' }
        }
      },
      { $sort: { '_id': 1 } },
      {
        $project: {
          date: { 
            $dateFromParts: { 
              year: new Date().getFullYear(), 
              month: '$_id' 
            } 
          },
          amount: 1,
          _id: 0
        }
      }
    ]);
    const prevSales = await Order.aggregate([
      { 
        $match: { 
          status: 'delivered',
          createdAt: { $gte: subDays(startDate, 30), $lte: startDate }
        } 
      },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const currSales = await Order.aggregate([
      { $match: { status: 'delivered', createdAt: { $gte: startDate } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const salesGrowth = prevSales[0]?.total ? 
      (((currSales[0]?.total || 0) - (prevSales[0]?.total || 0)) / prevSales[0].total * 100).toFixed(1) : 0;

    // Additional Stats
    const topProducts = await Order.aggregate([
      { $match: { status: 'delivered', createdAt: { $gte: startDate } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          sales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          name: { $first: '$items.name' }
        }
      },
      { $sort: { sales: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, name: 1, sales: 1 } }
    ]);

    const categoryDistribution = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $lookup: { 
        from: 'categories', 
        localField: '_id', 
        foreignField: '_id', 
        as: 'category' 
      } },
      { $unwind: '$category' },
      { $project: { _id: 0, name: '$category.name', count: 1 } }
    ]);

    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('userId', 'name')
      .select('orderNumber totalAmount status createdAt');

    const orderStatusDistribution = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } }
    ]);

    res.status(200).json({
      totalUsers,
      newUsers,
      activeUsers,
      userGrowth,
      totalOrders,
      pendingOrders,
      completedOrders,
      orderGrowth,
      totalProducts,
      outOfStockProducts,
      lowStockProducts,
      totalCategories,
      activeCategories,
      totalReviews,
      averageRating,
      recentReviews,
      totalSales,
      monthlySales: monthlySalesData[monthlySalesData.length - 1]?.amount || 0,
      todaySales: todaySales[0]?.total || 0,
      salesGrowth,
      monthlySalesData,
      topProducts,
      categoryDistribution,
      recentOrders,
      orderStatusDistribution
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Server error fetching dashboard stats' });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    // No filtering by isActive so that all users are returned
    const filter = search 
      ? { 
          $or: [
            { name: { $regex: search, $options: "i" } }, 
            { email: { $regex: search, $options: "i" } }
          ]
        }
      : {};
    
    const users = await User.find(filter)
      .select("-password")
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    // Ensure each user object has an explicit boolean for isActive.
    const transformedUsers = users.map(u => {
      const userObj = u.toObject();
      userObj.isActive = userObj.hasOwnProperty('isActive') ? Boolean(userObj.isActive) : false;
      return userObj;
    });
    
    const total = await User.countDocuments(filter);
    
    res.status(200).json({ 
      users: transformedUsers, 
      total, 
      page: parseInt(page), 
      pages: Math.ceil(total / limit) 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    Object.assign(user, req.body);
    await user.save();
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error updating user', error: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    user.isActive = false;
    await user.save();
    res.status(200).json({ message: "User deactivated" });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting user', error: error.message });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = status ? { status } : {};
    
    const orders = await Order.find(filter)
      .populate("userId", "name email")
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Order.countDocuments(filter);
    
    res.status(200).json({ 
      orders, 
      total, 
      page: parseInt(page), 
      pages: Math.ceil(total / limit) 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching orders', error: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status, trackingNumber } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    order.status = status || order.status;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    await order.save();
    
    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({ message: 'Error updating order', error: error.message });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.status === "delivered") 
      return res.status(400).json({ message: "Cannot delete delivered order" });
    
    await order.deleteOne();
    res.status(200).json({ message: "Order deleted" });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting order', error: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error creating product', error: error.message });
  }
};

export const getAllProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category } = req.query;
    // Removed the isActive filter to show all products
    const filter = {};
    if (search) filter.name = { $regex: search, $options: "i" };
    if (category) filter.category = category;
    
    const products = await Product.find(filter)
      .populate("category", "name")
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Product.countDocuments(filter);
    
    res.status(200).json({ 
      products, 
      total, 
      page: parseInt(page), 
      pages: Math.ceil(total / limit) 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products', error: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    
    Object.assign(product, req.body);
    await product.save();
    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error updating product', error: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    
    product.isActive = false;
    await product.save();
    res.status(200).json({ message: "Product deactivated" });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting product', error: error.message });
  }
};

export const createCategory = async (req, res) => {
  try {
    const categoryData = Array.isArray(req.body) ? req.body : [req.body];
    const categories = await Category.insertMany(categoryData);
    res.status(201).json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Error creating category', error: error.message });
  }
};

export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate("parentCategory", "name");
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching categories', error: error.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    
    Object.assign(category, req.body);
    await category.save();
    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: 'Error updating category', error: error.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    
    category.isActive = false;
    await category.save();
    res.status(200).json({ message: "Category deactivated" });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting category', error: error.message });
  }
};

export const getAllReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10, productId } = req.query;
    const filter = productId ? { productId } : {};
    
    const reviews = await Review.find(filter)
      .populate("userId", "name")
      .populate("productId", "name")
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Review.countDocuments(filter);
    
    res.status(200).json({ 
      reviews, 
      total, 
      page: parseInt(page), 
      pages: Math.ceil(total / limit) 
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error: error.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found" });
    
    await review.deleteOne();
    const reviews = await Review.find({ productId: review.productId });
    const product = await Product.findById(review.productId);
    
    product.ratings.average = reviews.length ? 
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    product.ratings.count = reviews.length;
    await product.save();
    
    res.status(200).json({ message: "Review deleted" });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error: error.message });
  }
};

export const getAllWishlists = async (req, res, next) => {
    try {
        const wishlists = await Wishlist.find()
            .populate('userId', 'name email')
            .populate('productId', 'name price')
            .sort({ addedAt: -1 });

        res.status(200).json({
            success: true,
            wishlists
        });
    } catch (error) {
        next(error);
    }
};

export const deleteWishlist = async (req, res, next) => {
    try {
        const wishlist = await Wishlist.findByIdAndDelete(req.params.id);
        
        if (!wishlist) {
            return res.status(404).json({
                success: false,
                message: "Wishlist not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Wishlist deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};
