const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`MongoDB Connection Error: ${error.message}`);
    logger.error('Troubleshooting Checklist:');
    logger.error('1. Check if your current IP address is whitelisted in your MongoDB Atlas cluster (Network Access).');
    logger.error('2. Ensure your firewall or proxy is not blocking port 27017 or DNS SRV lookups.');
    logger.error('3. If you want to run MongoDB locally, change MONGO_URI in your .env file to a local instance (e.g., mongodb://127.0.0.1:27017/lumecart).');
    process.exit(1);
  }
};

module.exports = connectDB;
