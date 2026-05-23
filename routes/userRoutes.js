const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getAllUsers, getUser, updateUser, deleteUser, getUserOrders } = require('../controllers/userController');

router.use(protect, authorize('admin'));
router.get('/', getAllUsers);
router.get('/:id', getUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);
router.get('/:id/orders', getUserOrders);

module.exports = router;
