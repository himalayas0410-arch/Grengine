import express from 'express';
import dotenv from 'dotenv';
import { getSmtpConfig, processContactInquiry } from './api/_mailer.js';

dotenv.config();

const app = express();
app.use(express.json());

/**
 * POST /api/contact
 * Processes inquiry form and sends email notifications via configured SMTP.
 */
app.post('/api/contact', async (req, res) => {
  try {
    const result = await processContactInquiry(req.body || {});
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[GEE AAR ELECTRO CHEM] SMTP send error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to send inquiry email. Please try again or contact us directly.',
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  const smtp = getSmtpConfig();
  console.log(`[GEE AAR ELECTRO CHEM Backend] Server running on port ${PORT}`);
  console.log(`[SMTP Sender]: ${smtp.user} | [Recipients]: ${smtp.to}`);
});
