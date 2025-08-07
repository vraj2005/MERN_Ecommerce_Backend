import Cart from "../models/cartModel.js";
import Product from "../models/productModel.js";

export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id }).populate(
      "items.productId",
      "name price discountPrice stock images isActive"
    );
    if (!cart) {
      return res.status(200).json({ items: [], total: 0 });
    }
    const validItems = cart.items.filter(
      (item) => item.productId && item.productId.isActive && item.productId.stock >= item.quantity
    );
    const total = validItems.reduce((sum, item) => {
      const price = item.productId.discountPrice || item.productId.price;
      return sum + price * item.quantity;
    }, 0);
    res.status(200).json({ items: validItems, total });
  } catch (error) {
    console.error('Get Cart Error:', error);
    res.status(500).json({ message: "Server error while fetching cart" });
  }
};

export const addToCart = async (req, res) => {
  const { productId, quantity } = req.body;
  if (!productId || !quantity || quantity < 1) return res.status(400).json({ message: "Invalid input" });

  const product = await Product.findById(productId);
  if (!product || !product.isActive || product.stock < quantity) return res.status(400).json({ message: "Product unavailable or out of stock" });

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) cart = new Cart({ userId: req.user._id, items: [] });

  const itemIndex = cart.items.findIndex(i => i.productId.toString() === productId);
  if (itemIndex > -1) {
    const newQuantity = cart.items[itemIndex].quantity + quantity;
    if (product.stock < newQuantity) return res.status(400).json({ message: "Insufficient stock" });
    cart.items[itemIndex].quantity = newQuantity;
  } else {
    cart.items.push({ productId, quantity });
  }

  await cart.save();
  await cart.populate("items.productId", "name price discountPrice stock images");
  const total = cart.items.reduce((sum, item) => {
    const price = item.productId.discountPrice || item.productId.price;
    return sum + price * item.quantity;
  }, 0);
  res.status(200).json({ items: cart.items, total });
};

export const updateCartItem = async (req, res) => {
  const { productId, quantity } = req.body;
  if (!productId || !quantity || quantity < 1) return res.status(400).json({ message: "Invalid input" });

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) return res.status(404).json({ message: "Cart not found" });

  const itemIndex = cart.items.findIndex(i => i.productId.toString() === productId);
  if (itemIndex === -1) return res.status(404).json({ message: "Item not in cart" });

  const product = await Product.findById(productId);
  if (!product || !product.isActive || product.stock < quantity) return res.status(400).json({ message: "Product unavailable or out of stock" });

  cart.items[itemIndex].quantity = quantity;
  await cart.save();
  await cart.populate("items.productId", "name price discountPrice stock images");
  const total = cart.items.reduce((sum, item) => {
    const price = item.productId.discountPrice || item.productId.price;
    return sum + price * item.quantity;
  }, 0);
  res.status(200).json({ items: cart.items, total });
};

export const removeFromCart = async (req, res) => {
  const { productId } = req.body;
  if (!productId) return res.status(400).json({ message: "Product ID required" });

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) return res.status(404).json({ message: "Cart not found" });

  cart.items = cart.items.filter(i => i.productId.toString() !== productId);
  await cart.save();
  await cart.populate("items.productId", "name price discountPrice stock images");
  const total = cart.items.reduce((sum, item) => {
    const price = item.productId.discountPrice || item.productId.price;
    return sum + price * item.quantity;
  }, 0);
  res.status(200).json({ items: cart.items, total });
};

export const clearCart = async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
  res.status(200).json({ items: [], total: 0 });
};