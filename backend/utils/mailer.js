const nodemailer = require('nodemailer');

// Lazily built so the app can boot with no SMTP configured at all — email
// sending is best-effort, never something registration/checkout should fail on.
function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// User-supplied strings (name, address lines, product names) land inside
// HTML emails — escape them so they can't break the markup or inject links.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

// Shared send step: logs and swallows any failure rather than throwing, so a
// broken/missing SMTP config never breaks the request that triggered it.
async function send({ to, subject, html, label }) {
  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[mailer] SMTP not configured — skipping ${label} email to ${to}`);
    return;
  }

  const fromAddress = process.env.EMAIL_FROM || process.env.SMTP_USER;

  try {
    await transporter.sendMail({ from: `"Trendora" <${fromAddress}>`, to, subject, html });
    console.log(`[mailer] ${label} email sent to ${to}`);
  } catch (err) {
    console.error(`[mailer] Failed to send ${label} email to ${to}:`, err.message);
  }
}

async function sendWelcomeEmail(user) {
  await send({
    to: user.email,
    subject: 'Welcome to Trendora',
    label: 'welcome',
    html: `
      <div style="font-family: -apple-system, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #2b2622;">
        <h2 style="font-weight: 600;">Welcome, ${escapeHtml(user.name)}!</h2>
        <p>Thanks for creating a Trendora account — we're glad to have you.</p>
        <p>Browse the latest collection, save favorites to your wishlist, and check out whenever you're ready.</p>
        <p style="color: #8a8078; font-size: 0.85rem; margin-top: 2rem;">— The Trendora team</p>
      </div>
    `,
  });
}

async function sendOrderConfirmationEmail(user, order) {
  const itemRows = order.orderItems
    .map(
      (item) => `
        <tr>
          <td style="padding: 0.5rem 0; border-bottom: 1px solid #ece5df;">${escapeHtml(item.name)} &times; ${item.quantity}</td>
          <td style="padding: 0.5rem 0; border-bottom: 1px solid #ece5df; text-align: right;">$${(item.price * item.quantity).toFixed(2)}</td>
        </tr>
      `
    )
    .join('');

  const addr = order.shippingAddress;
  const addressLines = [addr.fullName, addr.line1, addr.line2, `${addr.city}${addr.state ? ', ' + addr.state : ''} ${addr.postalCode}`, addr.country]
    .filter(Boolean)
    .map(escapeHtml)
    .join('<br />');

  await send({
    to: user.email,
    subject: `Your Trendora order #${order._id.toString().slice(-8).toUpperCase()} is confirmed`,
    label: 'order confirmation',
    html: `
      <div style="font-family: -apple-system, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #2b2622;">
        <h2 style="font-weight: 600;">Thanks for your order, ${escapeHtml(user.name)}!</h2>
        <p>Order <strong>#${order._id.toString().slice(-8).toUpperCase()}</strong> is confirmed and being processed.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 1.5rem 0;">
          ${itemRows}
          <tr>
            <td style="padding-top: 0.75rem; font-weight: 600;">Total</td>
            <td style="padding-top: 0.75rem; font-weight: 600; text-align: right;">$${order.totalPrice.toFixed(2)}</td>
          </tr>
        </table>
        <p><strong>Shipping to:</strong><br />${addressLines}</p>
        <p><strong>Payment method:</strong> ${escapeHtml(order.paymentMethod)}</p>
        <p style="color: #8a8078; font-size: 0.85rem; margin-top: 2rem;">— The Trendora team</p>
      </div>
    `,
  });
}

module.exports = { sendWelcomeEmail, sendOrderConfirmationEmail };
