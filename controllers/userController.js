import User from "../models/userModel.js";
import jwt from "jsonwebtoken";

const generateToken = (id, role) => jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });

export const registerUser = async (req, res) => {
  const { name, email, password, phone, address } = req.body;
  if (!name || !email || !password || !phone || !address) return res.status(400).json({ message: "Missing fields" });

  const userExists = await User.findOne({ email });
  if (userExists) return res.status(400).json({ message: "Email already in use" });

  const user = await User.create({ name, email, password, phone, address });
  res.status(201).json({
    token: generateToken(user._id, user.role),
    user: { id: user._id, name, email, phone, address, role: user.role },
  });
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Missing fields" });

  const user = await User.findOne({ email });
  if (!user || !user.isActive || !(await user.matchPassword(password))) return res.status(401).json({ message: "Invalid credentials or inactive user" });

  res.status(200).json({
    token: generateToken(user._id, user.role),
    user: { id: user._id, name: user.name, email, phone: user.phone, address: user.address, role: user.role },
  });
};

export const getProfile = async (req, res) => {
  res.status(200).json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    phone: req.user.phone,
    address: req.user.address,
    role: req.user.role,
  });
};

export const updateProfile = async (req, res) => {
  const user = req.user;
  user.name = req.body.name || user.name;
  user.email = req.body.email || user.email;
  user.phone = req.body.phone || user.phone;
  if (req.body.password) user.password = req.body.password;
  if (req.body.address) user.address = req.body.address;
  await user.save();

  res.status(200).json({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
  });
};