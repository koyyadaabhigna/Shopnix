const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    auth: {
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD,
    },
  });

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to,
      subject,
      html,
      text,
    });
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error(`Email error: ${error.message}`);
    throw error;
  }
};

const orderConfirmationEmail = (order, user) => ({
  to: user.email,
  subject: `Order Confirmed - ${order.orderNumber} | LumeCart`,
  html: `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #fff;">
      <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 40px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">LumeCart</h1>
        <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0;">Your order is confirmed!</p>
      </div>
      <div style="padding: 32px; background: #fafafa;">
        <h2 style="color: #1e1b4b; margin: 0 0 8px;">Hello ${user.name},</h2>
        <p style="color: #6b7280;">Thank you for your purchase. Your order <strong style="color: #6366f1">${order.orderNumber}</strong> has been confirmed.</p>
        <div style="background: white; border-radius: 12px; padding: 24px; margin: 24px 0; border: 1px solid #e5e7eb;">
          <h3 style="color: #374151; margin: 0 0 16px;">Order Summary</h3>
          ${order.items
            .map(
              (item) => `
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f3f4f6;">
              <span style="color: #4b5563;">${item.name} × ${item.quantity}</span>
              <span style="color: #374151; font-weight: 600;">$${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          `
            )
            .join('')}
          <div style="display: flex; justify-content: space-between; padding: 16px 0 0; font-weight: 700; color: #1e1b4b; font-size: 18px;">
            <span>Total</span>
            <span>$${order.totalPrice.toFixed(2)}</span>
          </div>
        </div>
        <div style="background: white; border-radius: 12px; padding: 24px; border: 1px solid #e5e7eb;">
          <h3 style="color: #374151; margin: 0 0 12px;">Shipping To</h3>
          <p style="color: #6b7280; margin: 0;">${order.shippingAddress.street}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}, ${order.shippingAddress.country}</p>
        </div>
      </div>
      <div style="background: #f9fafb; padding: 24px; text-align: center; border-radius: 0 0 12px 12px; border-top: 1px solid #e5e7eb;">
        <p style="color: #9ca3af; font-size: 14px; margin: 0;">© 2024 LumeCart. All rights reserved.</p>
      </div>
    </div>
  `,
});

const orderStatusUpdateEmail = (order, user) => ({
  to: user.email,
  subject: `Order ${order.orderNumber} - Status Updated to ${order.orderStatus.toUpperCase()}`,
  html: `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 32px; text-align: center; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0;">LumeCart</h1>
      </div>
      <div style="padding: 32px; background: #fafafa;">
        <h2 style="color: #1e1b4b;">Order Update</h2>
        <p style="color: #6b7280;">Hi ${user.name}, your order <strong style="color: #6366f1">${order.orderNumber}</strong> status has been updated.</p>
        <div style="background: white; border-radius: 12px; padding: 24px; text-align: center; border: 2px solid #6366f1;">
          <p style="color: #6b7280; margin: 0 0 8px; font-size: 14px;">Current Status</p>
          <h2 style="color: #6366f1; margin: 0; text-transform: uppercase;">${order.orderStatus}</h2>
        </div>
        ${order.trackingNumber ? `<p style="color: #6b7280; margin-top: 16px;">Tracking Number: <strong>${order.trackingNumber}</strong></p>` : ''}
      </div>
    </div>
  `,
});

module.exports = { sendEmail, orderConfirmationEmail, orderStatusUpdateEmail };
