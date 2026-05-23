const Product = require('../models/Product');
const { AppError } = require('../middleware/error');
const { cloudinary } = require('../config/cloudinary');
const logger = require('../utils/logger');

// Advanced query helper
class APIFeatures {
  constructor(query, queryStr) {
    this.query = query;
    this.queryStr = queryStr;
  }
  search() {
    if (this.queryStr.keyword) {
      this.query = this.query.find({
        $text: { $search: this.queryStr.keyword },
      });
    }
    return this;
  }
  filter() {
    const queryObj = { ...this.queryStr };
    const excludeFields = ['keyword', 'page', 'sort', 'limit', 'fields'];
    excludeFields.forEach((el) => delete queryObj[el]);
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (m) => `$${m}`);
    this.query = this.query.find(JSON.parse(queryStr));
    return this;
  }
  sort() {
    if (this.queryStr.sort) {
      const sortBy = this.queryStr.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-createdAt');
    }
    return this;
  }
  paginate(resPerPage) {
    const page = parseInt(this.queryStr.page, 10) || 1;
    const limit = parseInt(this.queryStr.limit, 10) || resPerPage;
    const skip = (page - 1) * limit;
    this.query = this.query.skip(skip).limit(limit);
    this.page = page;
    this.limit = limit;
    return this;
  }
}

exports.getProducts = async (req, res) => {
  const resPerPage = 12;
  const totalProducts = await Product.countDocuments({ isActive: true });

  const features = new APIFeatures(Product.find({ isActive: true }), req.query)
    .search()
    .filter()
    .sort()
    .paginate(resPerPage);

  const products = await features.query;
  res.status(200).json({
    success: true,
    count: products.length,
    total: totalProducts,
    page: features.page || 1,
    pages: Math.ceil(totalProducts / (features.limit || resPerPage)),
    products,
  });
};

exports.getProduct = async (req, res) => {
  const product = await Product.findOne({
    $or: [
      { _id: req.params.id.match(/^[0-9a-fA-F]{24}$/) ? req.params.id : null },
      { slug: req.params.id },
    ],
  }).populate('reviews.user', 'name avatar');
  if (!product || !product.isActive) throw new AppError('Product not found', 404);
  res.status(200).json({ success: true, product });
};

exports.createProduct = async (req, res) => {
  const images = req.files?.map((f) => ({ public_id: f.filename, url: f.path })) || [];
  if (images.length === 0) throw new AppError('At least one product image is required', 400);

  const product = await Product.create({
    ...req.body,
    images,
    createdBy: req.user.id,
    tags: req.body.tags ? JSON.parse(req.body.tags) : [],
    features: req.body.features ? JSON.parse(req.body.features) : [],
  });
  logger.info(`Product created: ${product.name} by ${req.user.email}`);
  res.status(201).json({ success: true, product });
};

exports.updateProduct = async (req, res) => {
  let product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);

  const updateData = { ...req.body };
  if (req.body.tags) updateData.tags = JSON.parse(req.body.tags);
  if (req.body.features) updateData.features = JSON.parse(req.body.features);

  if (req.files?.length > 0) {
    const newImages = req.files.map((f) => ({ public_id: f.filename, url: f.path }));
    updateData.images = [...product.images, ...newImages];
  }

  product = await Product.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });
  res.status(200).json({ success: true, product });
};

exports.deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);

  // Delete images from Cloudinary
  for (const image of product.images) {
    await cloudinary.uploader.destroy(image.public_id);
  }
  await product.deleteOne();
  logger.info(`Product deleted: ${product.name}`);
  res.status(200).json({ success: true, message: 'Product deleted' });
};

exports.deleteProductImage = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);
  const imageId = req.params.imageId;
  const image = product.images.find((img) => img.public_id === imageId);
  if (!image) throw new AppError('Image not found', 404);
  await cloudinary.uploader.destroy(imageId);
  product.images = product.images.filter((img) => img.public_id !== imageId);
  await product.save();
  res.status(200).json({ success: true, product });
};

exports.createReview = async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found', 404);

  const existingReview = product.reviews.find(
    (r) => r.user.toString() === req.user.id.toString()
  );
  if (existingReview) {
    existingReview.rating = rating;
    existingReview.comment = comment;
  } else {
    product.reviews.push({ user: req.user.id, name: req.user.name, rating, comment });
  }
  product.recalculateRatings();
  await product.save();
  res.status(200).json({ success: true, message: 'Review submitted' });
};

exports.getFeaturedProducts = async (req, res) => {
  const products = await Product.find({ isFeatured: true, isActive: true }).limit(8);
  res.status(200).json({ success: true, products });
};

exports.getCategories = async (req, res) => {
  const categories = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  res.status(200).json({ success: true, categories });
};
