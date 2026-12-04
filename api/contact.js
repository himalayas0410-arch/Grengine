import { processContactInquiry } from './_mailer.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const result = await processContactInquiry(req.body || {});
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('SMTP email send failed:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to send inquiry email. Please try again or contact us directly.',
    });
  }
}
