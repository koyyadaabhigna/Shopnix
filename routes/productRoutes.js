const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const {
  getProducts, getProduct, createProduct, updateProduct,
  deleteProduct, deleteProductImage, createReview,
  getFeaturedProducts, getCategories,
} = require('../controllers/productController');

router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/categories', getCategories);
router.get('/:id', getProduct);

router.use(protect);
router.post('/:id/reviews', createReview);

router.use(authorize('admin'));
router.post('/', upload.array('images', 5), createProduct);
router.put('/:id', upload.array('images', 5), updateProduct);
router.delete('/:id', deleteProduct);
router.delete('/:id/images/:imageId', deleteProductImage);

module.exports = router;
