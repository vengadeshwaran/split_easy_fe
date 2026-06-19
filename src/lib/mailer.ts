import api from './api';

interface MailPayload {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

export async function sendMail(payload: MailPayload): Promise<void> {
  await api.post('/send-mail', payload);
}

// Pre-built templates

export function sendSettlementReminder(to: string, fromName: string, amount: string, currency: string) {
  return sendMail({
    to,
    subject: `Payment Reminder from ${fromName} — SplitEasy`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
        <h2 style="color:#4f46e5">SplitEasy Payment Reminder</h2>
        <p>Hi there,</p>
        <p><strong>${fromName}</strong> sent you a reminder about an outstanding balance of
          <strong style="color:#dc2626">${currency} ${amount}</strong>.</p>
        <p>Please log in to SplitEasy to review and settle your split expenses.</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0"/>
        <p style="font-size:11px;color:#9ca3af">This is an automated reminder from SplitEasy.</p>
      </div>
    `,
  });
}

export function sendWelcomeEmail(to: string, name: string) {
  return sendMail({
    to,
    subject: 'Welcome to SplitEasy!',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
        <h2 style="color:#4f46e5">Welcome to SplitEasy, ${name}!</h2>
        <p>You can now split expenses with friends and groups, track settlements, and send payment reminders — all in one place.</p>
        <p style="margin-top:24px">Happy splitting!</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0"/>
        <p style="font-size:11px;color:#9ca3af">SplitEasy — Expense Splitting Made Simple</p>
      </div>
    `,
  });
}
