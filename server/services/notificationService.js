import { query } from '../config/db.js';
import { sendEmail } from './emailService.js';

export async function createNotification({
  userId,
  type,
  title,
  message,
  link = null,
  metadata = {},
  email = null,
  emailSubject = null,
  emailHtml = null,
  client = null,
}) {
  const executor = client || { query };
  let emailSent = false;

  if (email && emailSubject && emailHtml) {
    const res = await sendEmail({
      to: email,
      subject: emailSubject,
      html: emailHtml,
      text: message,
    });
    emailSent = res.sent;
  }

  const { rows } = await executor.query(
    `INSERT INTO notifications (user_id, type, title, message, link, email_sent, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
     RETURNING *`,
    [userId, type, title, message, link, emailSent, JSON.stringify(metadata)]
  );

  return rows[0];
}
