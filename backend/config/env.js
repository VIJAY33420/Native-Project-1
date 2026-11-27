const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventsphere',
  jwtSecret: process.env.JWT_SECRET || 'eventsphere_dev_jwt_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  taxRatePercent: parseFloat(process.env.TAX_RATE_PERCENT) || 18,
  platformFeePercent: parseFloat(process.env.PLATFORM_FEE_PERCENT) || 2.5,
};

config.isRazorpayConfigured = Boolean(config.razorpayKeyId && config.razorpayKeySecret);

module.exports = config;
