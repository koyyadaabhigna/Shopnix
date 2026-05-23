const User = require('../models/User');
const Order = require('../models/Order');
const { AppError } = require('../middleware/error');

exports.getAllUsers = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 20;
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, users, total, page, pages: Math.ceil(total / limit) });
};

exports.getUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  const orders = await Order.find({ user: req.params.id }).sort('-createdAt').limit(10);
  res.status(200).json({ success: true, user, orders });
};

exports.updateUser = async (req, res) => {
  const { name, email, role, isActive } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { name, email, role, isActive },
    { new: true, runValidators: true }
  );
  if (!user) throw new AppError('User not found', 404);
  res.status(200).json({ success: true, user });
};

exports.deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Cannot delete admin user', 400);
  await user.deleteOne();
  res.status(200).json({ success: true, message: 'User deleted' });
};
