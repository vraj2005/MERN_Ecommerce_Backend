import Payment from "../models/paymentModel.js";
import Order from "../models/orderModel.js";

export const createPayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { orderId, paymentMethod, transactionId } = req.body;
    const order = await Order.findById(orderId).session(session);
    if (!order || order.userId.toString() !== req.user._id.toString()) throw new Error("Order not found");
    if (order.paymentStatus !== "pending" || order.status !== "pending") throw new Error("Payment already processed or order invalid");

    const payment = new Payment({
      userId: req.user._id,
      orderId,
      amount: order.totalAmount,
      paymentMethod,
      transactionId,
      status: "completed",
    });

    await payment.save({ session });
    order.paymentStatus = "completed";
    order.status = "processing";
    await order.save({ session });

    await session.commitTransaction();
    res.status(201).json(payment);
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

export const getPaymentById = async (req, res) => {
  const payment = await Payment.findById(req.params.id).populate("orderId");
  if (!payment || payment.userId.toString() !== req.user._id.toString()) return res.status(404).json({ message: "Payment not found" });
  res.status(200).json(payment);
};