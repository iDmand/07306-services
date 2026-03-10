const { Resend } = require('resend');

let _resend = null;
function getClient() {
  if (!process.env.RESEND_API_KEY) return null;
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}
const FROM = () => process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';

function formatDate(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

// Sent to both customer and provider when a booking is created
async function sendBookingConfirmation({ customerEmail, customerName, providerEmail, providerName, providerAddress, serviceName, date, startTime, endTime }) {
  const resend = getClient();
  if (!resend) return;

  const dateStr = formatDate(date);

  await Promise.allSettled([
    // To customer
    resend.emails.send({
      from: FROM(),
      to: customerEmail,
      subject: `Booking Confirmed — ${serviceName} at ${providerName}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#1e293b">
          <h2 style="margin:0 0 4px">Booking Confirmed ✓</h2>
          <p style="margin:0 0 24px;color:#64748b">Here are your appointment details.</p>
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:120px">Provider</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${providerName}</td></tr>
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Service</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${serviceName}</td></tr>
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Date</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${dateStr}</td></tr>
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Time</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${startTime} – ${endTime}</td></tr>
            ${providerAddress ? `<tr><td style="padding:10px 0;color:#64748b">Address</td><td style="padding:10px 0;font-weight:600">${providerAddress}</td></tr>` : ''}
          </table>
          <p style="margin:24px 0 0;font-size:13px;color:#94a3b8">07306Services — Jersey City, NJ</p>
        </div>
      `,
    }),

    // To provider
    resend.emails.send({
      from: FROM(),
      to: providerEmail,
      subject: `New Booking — ${customerName} on ${dateStr}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#1e293b">
          <h2 style="margin:0 0 4px">New Booking 📅</h2>
          <p style="margin:0 0 24px;color:#64748b">You have a new appointment.</p>
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:120px">Customer</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${customerName}</td></tr>
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Service</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${serviceName}</td></tr>
            <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Date</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${dateStr}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b">Time</td><td style="padding:10px 0;font-weight:600">${startTime} – ${endTime}</td></tr>
          </table>
          <p style="margin:24px 0 0;font-size:13px;color:#94a3b8">07306Services — Jersey City, NJ</p>
        </div>
      `,
    }),
  ]);
}

// Sent when a booking is confirmed or cancelled
async function sendStatusUpdate({ toEmail, toName, actorName, serviceName, providerName, date, startTime, status }) {
  const resend = getClient();
  if (!resend) return;

  const dateStr = formatDate(date);
  const isConfirmed = status === 'confirmed';
  const label = isConfirmed ? 'Confirmed ✓' : 'Cancelled';
  const color = isConfirmed ? '#16a34a' : '#dc2626';

  await resend.emails.send({
    from: FROM(),
    to: toEmail,
    subject: `Booking ${label} — ${serviceName} on ${dateStr}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#1e293b">
        <h2 style="margin:0 0 4px;color:${color}">Booking ${label}</h2>
        <p style="margin:0 0 24px;color:#64748b">${actorName} ${isConfirmed ? 'confirmed' : 'cancelled'} this appointment.</p>
        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:120px">Provider</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${providerName}</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Service</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${serviceName}</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#64748b">Date</td><td style="padding:10px 0;border-bottom:1px solid #e2e8f0;font-weight:600">${dateStr}</td></tr>
          <tr><td style="padding:10px 0;color:#64748b">Time</td><td style="padding:10px 0;font-weight:600">${startTime}</td></tr>
        </table>
        <p style="margin:24px 0 0;font-size:13px;color:#94a3b8">07306Services — Jersey City, NJ</p>
      </div>
    `,
  }).catch(() => {});
}

module.exports = { sendBookingConfirmation, sendStatusUpdate };
