import mongoose from "mongoose";
import Order from "../models/orderModel.js";
import Product from "../models/productModel.js";
import Cart from "../models/cartModel.js";

export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { paymentMethod, shippingAddress } = req.body;
    if (!paymentMethod || !shippingAddress) throw new Error("Missing payment method or shipping address");

    const cart = await Cart.findOne({ userId: req.user._id }).populate("items.productId");
    if (!cart || !cart.items.length) throw new Error("Cart is empty");

    const items = cart.items.map(item => ({
      productId: item.productId._id,
      quantity: item.quantity,
      price: item.productId.discountPrice || item.productId.price,
    }));

    for (const item of items) {
      const product = await Product.findById(item.productId).session(session);
      if (!product || !product.isActive || product.stock < item.quantity) throw new Error(`Invalid or insufficient stock for ${product.name}`);
      product.stock -= item.quantity;
      await product.save({ session });
    }

    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = new Order({
      userId: req.user._id,
      items,
      totalAmount,
      paymentMethod,
      shippingAddress,
    });

    await order.save({ session });
    cart.items = [];
    await cart.save({ session });

    await session.commitTransaction();
    res.status(201).json(order);
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

export const getUserOrders = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const orders = await Order.find({ userId: req.user._id })
    .populate("items.productId", "name price images")
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });
  const total = await Order.countDocuments({ userId: req.user._id });
  res.status(200).json({ orders, total, page: parseInt(page), pages: Math.ceil(total / limit) });
};

export const getOrderById = async (req, res) => {
  const order = await Order.findById(req.params.id).populate("items.productId", "name price images");
  if (!order || order.userId.toString() !== req.user._id.toString()) return res.status(404).json({ message: "Order not found" });
  res.status(200).json(order);
};

export const cancelOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const order = await Order.findById(req.params.id).session(session);
    if (!order || order.userId.toString() !== req.user._id.toString()) throw new Error("Order not found");
    if (order.status !== "pending") throw new Error("Order cannot be cancelled");

    order.status = "cancelled";
    for (const item of order.items) {
      const product = await Product.findById(item.productId).session(session);
      product.stock += item.quantity;
      await product.save({ session });
    }

    await order.save({ session });
    await session.commitTransaction();
    res.status(200).json(order);
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
};