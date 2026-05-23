require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const logger = require('./logger');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected for seeding');
};

const seedData = async () => {
  await connectDB();

  // Wipe existing data
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Coupon.deleteMany({})]);
  console.log('Existing data cleared');

  // Create admin user
  const adminPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123456', 12);
  const admin = await User.create({
    name: 'Admin User',
    email: process.env.ADMIN_EMAIL || 'admin@lumecart.com',
    password: adminPassword,
    role: 'admin',
    isEmailVerified: true,
  });
  console.log(`Admin created: ${admin.email}`);

  // Sample products (no images – admin should upload real ones via the panel)
  const sampleProducts = [
    {
      name: 'Premium Wireless Headphones Pro',
      description: 'Experience crystal-clear sound with our flagship wireless headphones. Features active noise cancellation, 30-hour battery life, and premium comfort for all-day wear.',
      price: 299.99,
      discountPrice: 249.99,
      category: 'Electronics',
      brand: 'SoundWave',
      stock: 50,
      isFeatured: true,
      tags: ['wireless', 'audio', 'headphones', 'noise-cancelling'],
      features: ['30-hour battery', 'Active noise cancellation', 'Foldable design', 'USB-C charging', 'Multipoint pairing'],
      images: [{ public_id: 'demo_headphones', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop' }],
    },
    {
      name: 'Smart Fitness Watch Series 5',
      description: 'Track your health and fitness goals with precision. Heart rate monitoring, sleep tracking, GPS, and 7-day battery life in a sleek design.',
      price: 199.99,
      discountPrice: 169.99,
      category: 'Electronics',
      brand: 'FitTech',
      stock: 75,
      isFeatured: true,
      tags: ['smartwatch', 'fitness', 'health', 'wearable'],
      features: ['Heart rate monitor', 'GPS tracking', '7-day battery', 'Water resistant IP68', '100+ workout modes'],
      images: [{ public_id: 'demo_watch', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=600&fit=crop' }],
    },
    {
      name: 'Minimalist Leather Backpack',
      description: 'Crafted from genuine full-grain leather, this backpack combines timeless style with modern functionality. Fits 15" laptop, multiple organisers.',
      price: 149.99,
      category: 'Fashion',
      brand: 'LeatherCo',
      stock: 30,
      isFeatured: true,
      tags: ['bag', 'leather', 'backpack', 'travel'],
      features: ['Full-grain leather', '15" laptop compartment', 'YKK zippers', 'Padded straps', '25L capacity'],
      images: [{ public_id: 'demo_bag', url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&h=600&fit=crop' }],
    },
    {
      name: 'Ceramic Pour-Over Coffee Set',
      description: 'Elevate your morning ritual with our handcrafted ceramic pour-over set. Includes dripper, carafe, and two matching mugs in a matte finish.',
      price: 89.99,
      discountPrice: 74.99,
      category: 'Home & Garden',
      brand: 'BrewCraft',
      stock: 40,
      isFeatured: false,
      tags: ['coffee', 'kitchen', 'ceramic', 'pour-over'],
      features: ['Handcrafted ceramic', 'Set of 4 pieces', 'Dishwasher safe', 'Holds 600ml', 'Gift-ready packaging'],
      images: [{ public_id: 'demo_coffee', url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&h=600&fit=crop' }],
    },
    {
      name: 'Professional Running Shoes',
      description: 'Built for performance and comfort, these running shoes feature responsive cushioning, breathable mesh upper, and durable rubber outsole.',
      price: 129.99,
      category: 'Sports',
      brand: 'SpeedRun',
      stock: 60,
      isFeatured: true,
      tags: ['shoes', 'running', 'sports', 'fitness'],
      features: ['Responsive foam cushioning', 'Breathable mesh upper', 'Anti-slip outsole', 'Lightweight 220g', 'Wide toe box'],
      images: [{ public_id: 'demo_shoes', url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop' }],
    },
    {
      name: '4K Mirrorless Camera Kit',
      description: 'Capture life in stunning 4K detail. This mirrorless camera kit includes body, 18-55mm kit lens, extra battery, and 64GB SD card.',
      price: 899.99,
      discountPrice: 799.99,
      category: 'Electronics',
      brand: 'PixelPro',
      stock: 20,
      isFeatured: true,
      tags: ['camera', '4k', 'photography', 'mirrorless'],
      features: ['24.2MP sensor', '4K 30fps video', '5-axis stabilisation', 'Wi-Fi & Bluetooth', 'Weather sealed body'],
      images: [{ public_id: 'demo_camera', url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&h=600&fit=crop' }],
    },
    {
      name: 'Organic Skincare Essentials Kit',
      description: 'A complete skincare routine in one set. All products are certified organic, cruelty-free, and suitable for all skin types.',
      price: 79.99,
      discountPrice: 64.99,
      category: 'Beauty',
      brand: 'GlowNature',
      stock: 45,
      isFeatured: false,
      tags: ['skincare', 'organic', 'beauty', 'natural'],
      features: ['Certified organic ingredients', 'Cruelty-free', 'All skin types', 'No parabens', 'Eco-friendly packaging'],
      images: [{ public_id: 'demo_skincare', url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&h=600&fit=crop' }],
    },
    {
      name: 'Ergonomic Office Chair',
      description: 'Work in comfort all day with lumbar support, adjustable armrests, breathable mesh back, and 360° swivel. Built for professionals.',
      price: 449.99,
      discountPrice: 389.99,
      category: 'Home & Garden',
      brand: 'ErgoSit',
      stock: 15,
      isFeatured: true,
      tags: ['chair', 'office', 'ergonomic', 'work-from-home'],
      features: ['Lumbar support', 'Adjustable armrests', 'Breathable mesh back', 'Height adjustable', '5-year warranty'],
      images: [{ public_id: 'demo_chair', url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=600&h=600&fit=crop' }],
    },
  ];

  const products = await Product.insertMany(sampleProducts.map(p => ({
    ...p,
    createdBy: admin._id,
    slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now(),
  })));
  console.log(`${products.length} products seeded`);

  // Sample coupons
  await Coupon.insertMany([
    { code: 'WELCOME10', description: '10% off your first order', discountType: 'percentage', discountValue: 10, minOrderAmount: 0, expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
    { code: 'SAVE20', description: '$20 off orders over $100', discountType: 'fixed', discountValue: 20, minOrderAmount: 100, expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) },
    { code: 'SUMMER25', description: '25% off summer sale (max $50)', discountType: 'percentage', discountValue: 25, maxDiscount: 50, minOrderAmount: 50, expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) },
  ]);
  console.log('Sample coupons seeded');

  console.log('\n✅ Seeding complete!');
  console.log(`Admin login: ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@123456'}`);
  process.exit(0);
};

seedData().catch(err => {
  console.error('Seeding error:', err);
  process.exit(1);
});
