import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  } else {
    // Safe JSON/stream transport when SMTP credentials are not configured
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  try {
    const mail = getTransporter();
    const info = await mail.sendMail({
      from: env.emailFrom,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ''),
      html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    if (env.nodeEnv !== 'test') {
      console.warn('[EmailService] Delivery failed:', err.message);
    }
    return { sent: false, error: err.message };
  }
}
