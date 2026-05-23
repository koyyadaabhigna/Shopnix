const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { uploadAvatar } = require('../config/cloudinary');
const {
  register, login, logout, getMe, updateProfile,
  changePassword, forgotPassword, resetPassword, toggleWishlist,
} = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);

router.use(protect);
router.get('/me', getMe);
router.put('/me', uploadAvatar.single('avatar'), updateProfile);
router.put('/change-password', changePassword);
router.put('/wishlist/:productId', toggleWishlist);

module.exports = router;
