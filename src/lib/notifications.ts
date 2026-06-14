import { Resend } from 'resend';

const RESEND_API_KEY = process.env.RESEND_API_KEY;

let resend: Resend | null = null;
if (RESEND_API_KEY) {
  resend = new Resend(RESEND_API_KEY);
}

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: EmailOptions) {
  try {
    if (resend) {
      console.log(`Sending real email via Resend to ${to}...`);
      const data = await resend.emails.send({
        from: 'Strot Events <noreply@strot.build>',
        to,
        subject,
        html,
      });
      return { success: true, data };
    } else {
      // Mock log for developer console
      console.log('\n==================================================');
      console.log(`[MOCK EMAIL SENT]`);
      console.log(`To:      ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body:    ${html.replace(/<[^>]*>/g, '').substring(0, 150)}...`);
      console.log('==================================================\n');
      return { success: true, mock: true };
    }
  } catch (error) {
    console.error('Error sending email notification:', error);
    // Silent fail in development, don't crash the server
    return { success: false, error };
  }
}
