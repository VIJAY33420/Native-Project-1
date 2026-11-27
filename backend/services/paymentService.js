const crypto = require('crypto');
const config = require('../config/env');
const { razorpayInstance, isRazorpayConfigured } = require('../config/razorpay');

const createPaymentOrder = async ({ amountInInr, receipt, notes = {} }) => {
  const amountInPaise = Math.round(Number(amountInInr) * 100);

  if (isRazorpayConfigured && razorpayInstance) {
    const order = await razorpayInstance.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      notes,
    });

    return {
      mode: 'razorpay',
      orderId: order.id,
      amount: order.amount,
      amountInInr,
      currency: order.currency,
      keyId: config.razorpayKeyId,
      simulationNotice: null,
    };
  }

  // Clearly labelled development simulation when Razorpay credentials are not configured
  const orderId = `sim_order_${crypto.randomBytes(8).toString('hex')}`;
  const simPaymentId = `sim_pay_${crypto.randomBytes(8).toString('hex')}`;
  const simSignature = crypto
    .createHmac('sha256', config.jwtSecret)
    .update(`${orderId}|${simPaymentId}|${amountInPaise}`)
    .digest('hex');

  return {
    mode: 'development_simulation',
    orderId,
    amount: amountInPaise,
    amountInInr,
    currency: 'INR',
    keyId: null,
    simulationTokens: {
      paymentId: simPaymentId,
      signature: simSignature,
    },
    simulationNotice:
      'Razorpay test credentials are not configured in .env. Running server-verified development payment simulation.',
  };
};

const verifyPaymentSignature = ({ mode, orderId, paymentId, signature, amountInPaise }) => {
  if (!orderId || !paymentId || !signature) {
    return false;
  }

  if (mode === 'razorpay') {
    if (!isRazorpayConfigured) return false;
    const expected = crypto
      .createHmac('sha256', config.razorpayKeySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (expected.length !== signature.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }

  if (mode === 'development_simulation') {
    if (isRazorpayConfigured) {
      // Do not allow simulation fallback when live/test Razorpay credentials are configured
      return false;
    }
    const expected = crypto
      .createHmac('sha256', config.jwtSecret)
      .update(`${orderId}|${paymentId}|${amountInPaise}`)
      .digest('hex');

    if (expected.length !== signature.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }

  return false;
};

module.exports = {
  createPaymentOrder,
  verifyPaymentSignature,
  isRazorpayConfigured,
};
