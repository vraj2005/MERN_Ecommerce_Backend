import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  type: { type: String, enum: ["pc-part", "prebuilt-pc", "accessory"], required: true },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, min: 0 },
  stock: { type: Number, required: true, min: 0 },
  images: [{ type: String }],
  warranty: { type: String, default: "No Warranty" },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  specifications: {
    cpu: String,
    gpu: String,
    ram: String,
    storage: String,
    motherboard: String,
    powerSupply: String,
    cooling: String,
    formFactor: String,
    display: String,
    refreshRate: String,
    resolution: String,
    ports: [String],
    connectivity: [String],
    rgbLighting: Boolean,
    features: [String],
  },
  weight: String,
  dimensions: String,
  ratings: { average: { type: Number, default: 0, min: 0, max: 5 }, count: { type: Number, default: 0 } },
}, { timestamps: true });

const Product = mongoose.model("Product", productSchema);
export default Product;