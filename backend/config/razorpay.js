const Razorpay = require('razorpay');
const config = require('./env');

let razorpayInstance = null;

if (config.isRazorpayConfigured) {
  razorpayInstance = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: config.razorpayKeySecret,
  });
}

module.exports = {
  razorpayInstance,
  isRazorpayConfigured: config.isRazorpayConfigured,
};
