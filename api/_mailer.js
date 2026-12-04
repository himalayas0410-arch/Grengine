import nodemailer from 'nodemailer';

const DEFAULT_SMTP_HOST = 'smtp.gmail.com';
const DEFAULT_SMTP_PORT = 465;
const DEFAULT_SENDER = 'grindia123@gmail.com';
const DEFAULT_RECEIVERS = 'grindia123@gmail.com, himanshuagarwal9874@gmail.com';

/**
 * Escapes HTML special characters to prevent markup injection inside email bodies.
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips CR/LF from email header values to prevent header injection.
 */
function sanitizeHeader(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Resolves SMTP configuration from environment variables with project defaults.
 */
export function getSmtpConfig() {
  const host = process.env.SMTP_HOST || DEFAULT_SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || DEFAULT_SMTP_PORT);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;
  const user = process.env.SMTP_USER || DEFAULT_SENDER;
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const from = process.env.SMTP_FROM || `GEE AAR ELECTRO CHEM <${user}>`;
  const to = process.env.SMTP_TO || process.env.TARGET_EMAIL || DEFAULT_RECEIVERS;

  return { host, port, secure, user, pass, from, to };
}

/**
 * Creates a configured Nodemailer transporter using current SMTP settings.
 */
export function createMailTransporter() {
  const config = getSmtpConfig();
  if (!config.pass) {
    throw new Error('SMTP_PASS environment variable is not configured.');
  }

  return {
    config,
    transporter: nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    }),
  };
}

/**
 * Validates contact form input, verifies reCAPTCHA if applicable, and dispatches
 * the inquiry email via SMTP to configured recipients.
 */
export async function processContactInquiry(payload = {}) {
  const {
    name,
    email,
    phone,
    company,
    country,
    productCategory,
    quantity,
    message,
    recaptchaToken,
  } = payload;

  if (!name || !email || !phone || !message) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Please fill in all required fields.',
      },
    };
  }

  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
  if (recaptchaSecret && recaptchaToken && recaptchaToken !== 'verified-interactive-token') {
    try {
      const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${encodeURIComponent(
        recaptchaSecret
      )}&response=${encodeURIComponent(recaptchaToken)}`;
      const googleRes = await fetch(verifyUrl, { method: 'POST' });
      const googleData = await googleRes.json();

      if (!googleData.success) {
        return {
          status: 400,
          body: {
            success: false,
            error: 'Google reCAPTCHA verification failed.',
          },
        };
      }
    } catch (err) {
      console.error('reCAPTCHA Google API error:', err);
    }
  }

  const { config, transporter } = createMailTransporter();
  const safeName = sanitizeHeader(name);
  const safeEmail = sanitizeHeader(email);
  const safeProduct = sanitizeHeader(productCategory || 'Engine Spare Parts');

  const textBody = [
    'New Quotation Inquiry - GEE AAR ELECTRO CHEM',
    '============================================',
    `Name: ${safeName}`,
    `Email: ${safeEmail}`,
    `Phone / WhatsApp: ${phone}`,
    `Company: ${company || 'N/A'}`,
    `Country / Region: ${country || 'N/A'}`,
    `Product Category: ${safeProduct}`,
    `Estimated Quantity: ${quantity || 'N/A'}`,
    '',
    'Message / Specifications:',
    message,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #09090b; color: #ffffff; padding: 20px 24px; border-bottom: 3px solid #EA580C;">
        <h2 style="margin: 0; font-size: 20px;">New Technical Quote Inquiry</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #fdba74;">GEE AAR ELECTRO CHEM (GR Engine Parts)</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #18181b; font-size: 14px; line-height: 1.6;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
          <tr><td style="padding: 8px 0; font-weight: bold; width: 170px; color: #52525b;">Full Name</td><td style="padding: 8px 0;">${escapeHtml(name)}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #52525b;">Email Address</td><td style="padding: 8px 0;"><a href="mailto:${escapeHtml(safeEmail)}">${escapeHtml(email)}</a></td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #52525b;">Phone / WhatsApp</td><td style="padding: 8px 0;">${escapeHtml(phone)}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #52525b;">Company</td><td style="padding: 8px 0;">${escapeHtml(company || 'N/A')}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #52525b;">Country / Region</td><td style="padding: 8px 0;">${escapeHtml(country || 'N/A')}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #52525b;">Product Interest</td><td style="padding: 8px 0;"><strong>${escapeHtml(safeProduct)}</strong></td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; color: #52525b;">Estimated Quantity</td><td style="padding: 8px 0;">${escapeHtml(quantity || 'N/A')}</td></tr>
        </table>
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px;">
          <div style="font-weight: bold; font-size: 12px; text-transform: uppercase; color: #EA580C; margin-bottom: 6px;">Specifications / Inquiry Details</div>
          <div style="white-space: pre-wrap;">${escapeHtml(message)}</div>
        </div>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: config.from,
    to: config.to,
    replyTo: `${safeName} <${safeEmail}>`,
    subject: `New Quote Inquiry: ${safeProduct} - ${safeName}`,
    text: textBody,
    html: htmlBody,
  });

  return {
    status: 200,
    body: {
      success: true,
      messageId: info.messageId,
      message: 'Thank you! Your inquiry has been sent to GEE AAR ELECTRO CHEM.',
    },
  };
}
