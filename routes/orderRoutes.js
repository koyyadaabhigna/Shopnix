const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createOrder, getMyOrders, getOrder, updateOrderToPaid,
  getAllOrders, updateOrderStatus, getAdminStats,
} = require('../controllers/orderController');

router.use(protect);
router.post('/', createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrder);
router.put('/:id/pay', updateOrderToPaid);

router.use(authorize('admin'));
router.get('/', getAllOrders);
router.put('/:id/status', updateOrderStatus);
router.get('/admin/stats', getAdminStats);

module.exports = router;
