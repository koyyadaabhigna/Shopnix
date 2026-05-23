const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const { AppError } = require('../middleware/error');
const { sendEmail, orderConfirmationEmail, orderStatusUpdateEmail } = require('../services/emailService');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const logger = require('../utils/logger');

exports.createOrder = async (req, res) => {
  const { items, shippingAddress, paymentMethod, couponCode } = req.body;

  if (!items?.length) throw new AppError('No order items', 400);

  // Verify stock and calculate prices
  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product || !product.isActive) throw new AppError(`Product ${item.product} not found`, 404);
    if (product.stock < item.quantity) {
      throw new AppError(`Insufficient stock for ${product.name}`, 400);
    }
    const price = product.discountPrice > 0 && product.discountPrice < product.price
      ? product.discountPrice : product.price;
    subtotal += price * item.quantity;
    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images[0]?.url || '',
      price,
      quantity: item.quantity,
    });
  }

  // Coupon
  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
    if (coupon) {
      const validity = coupon.isValid(subtotal, req.user.id);
      if (validity.valid) {
        discount = coupon.calculateDiscount(subtotal);
        appliedCoupon = coupon;
      }
    }
  }

  const shippingPrice = subtotal > 50 ? 0 : 9.99;
  const taxPrice = Math.round(subtotal * 0.08 * 100) / 100;
  const totalPrice = Math.round((subtotal - discount + shippingPrice + taxPrice) * 100) / 100;

  const order = await Order.create({
    user: req.user.id,
    items: orderItems,
    shippingAddress,
    paymentMethod,
    subtotal,
    shippingPrice,
    taxPrice,
    discount,
    totalPrice,
    couponCode: appliedCoupon ? couponCode : undefined,
    statusHistory: [{ status: 'pending' }],
  });

  // Deduct stock
  for (const item of items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity, sold: item.quantity },
    });
  }

  // Update coupon usage
  if (appliedCoupon) {
    appliedCoupon.usedCount += 1;
    appliedCoupon.usedBy.push(req.user.id);
    await appliedCoupon.save();
  }

  // Stripe payment intent
  let clientSecret = null;
  if (paymentMethod === 'stripe') {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalPrice * 100),
      currency: 'usd',
      metadata: { orderId: order._id.toString() },
    });
    clientSecret = paymentIntent.client_secret;
    order.paymentResult = { id: paymentIntent.id };
    await order.save();
  }

  // Send confirmation email
  try {
    const user = await User.findById(req.user.id);
    await sendEmail(orderConfirmationEmail(order, user));
  } catch (e) {
    logger.error(`Confirmation email failed: ${e.message}`);
  }

  logger.info(`Order created: ${order.orderNumber} for ${req.user.email}`);
  res.status(201).json({ success: true, order, clientSecret });
};

exports.getMyOrders = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 10;
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user.id }).sort('-createdAt').skip(skip).limit(limit),
    Order.countDocuments({ user: req.user.id }),
  ]);
  res.status(200).json({ success: true, orders, total, page, pages: Math.ceil(total / limit) });
};

exports.getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new AppError('Order not found', 404);
  if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('Not authorized', 403);
  }
  res.status(200).json({ success: true, order });
};

exports.updateOrderToPaid = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  order.isPaid = true;
  order.paidAt = Date.now();
  order.paymentResult = req.body.paymentResult;
  order.orderStatus = 'processing';
  await order.save();
  res.status(200).json({ success: true, order });
};

// Admin controllers
exports.getAllOrders = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 20;
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.status) filter.orderStatus = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, orders, total, page, pages: Math.ceil(total / limit) });
};

exports.updateOrderStatus = async (req, res) => {
  const { status, trackingNumber, note } = req.body;
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new AppError('Order not found', 404);

  const validTransitions = {
    pending: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: [],
  };

  if (!validTransitions[order.orderStatus]?.includes(status)) {
    throw new AppError(`Cannot transition from ${order.orderStatus} to ${status}`, 400);
  }

  order.orderStatus = status;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (status === 'delivered') order.deliveredAt = Date.now();
  if (status === 'cancelled') order.cancelledAt = Date.now();
  order.statusHistory.push({ status, note });
  await order.save();

  try {
    await sendEmail(orderStatusUpdateEmail(order, order.user));
  } catch (e) {
    logger.error(`Status email failed: ${e.message}`);
  }

  res.status(200).json({ success: true, order });
};

exports.getAdminStats = async (req, res) => {
  const [totalOrders, totalRevenue, totalUsers, totalProducts, recentOrders, salesByMonth, topProducts, ordersByStatus] = await Promise.all([
    Order.countDocuments({ isPaid: true }),
    Order.aggregate([{ $match: { isPaid: true } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
    User.countDocuments({ role: 'user' }),
    Product.countDocuments({ isActive: true }),
    Order.find().populate('user', 'name email').sort('-createdAt').limit(5),
    Order.aggregate([
      { $match: { isPaid: true, createdAt: { $gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $month: '$createdAt' }, revenue: { $sum: '$totalPrice' }, count: { $sum: 1 } } },
      { $sort: { '_id': 1 } },
    ]),
    Product.find({ isActive: true }).sort('-sold').limit(5).select('name sold images price'),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalUsers,
      totalProducts,
      recentOrders,
      salesByMonth,
      topProducts,
      ordersByStatus,
    },
  });
};
