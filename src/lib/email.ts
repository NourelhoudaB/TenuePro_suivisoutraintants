import { Resend } from 'resend';
import nodemailer from 'nodemailer';

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; provider: string; error?: string }> {
  const from = process.env.EMAIL_FROM || 'Tenue Pro <noreply@tenuepro.tn>';
  const recipients = Array.isArray(input.to) ? input.to : [input.to];

  // 1. Primary: Resend HTTP API (free tier friendly, no SMTP port blocks)
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { error } = await resend.emails.send({
        from,
        to: recipients,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      if (error) {
        console.error('[Email][Resend] Error:', error);
        return { ok: false, provider: 'resend', error: error.message };
      }
      return { ok: true, provider: 'resend' };
    } catch (err) {
      console.error('[Email][Resend] Exception:', err);
    }
  }

  // 2. Fallback: Nodemailer SMTP on port 587 or 465 (NEVER port 25)
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const rawPort = Number(process.env.SMTP_PORT || 587);
    const port = rawPort === 465 ? 465 : 587; // Enforce 587/465, never 25
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from,
        to: recipients.join(', '),
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      return { ok: true, provider: 'smtp' };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'SMTP error';
      console.error('[Email][SMTP] Error:', message);
      return { ok: false, provider: 'smtp', error: message };
    }
  }

  // 3. Dev / unconfigured fallback: log only
  console.info('[Email][Console]', { to: recipients, subject: input.subject });
  return { ok: true, provider: 'console' };
}
