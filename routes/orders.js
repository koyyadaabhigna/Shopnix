// routes/orders.js
const express = require('express');
const router = express.Router();
const {
  createOrder, getMyOrders, getOrder, updateOrderToPaid,
  getAllOrders, updateOrderStatus, getAdminStats
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/:id', protect, getOrder);
router.put('/:id/pay', protect, updateOrderToPaid);

// Admin
router.get('/', protect, authorize('admin'), getAllOrders);
router.put('/:id/status', protect, authorize('admin'), updateOrderStatus);
router.get('/admin/stats', protect, authorize('admin'), getAdminStats);

module.exports = router;
