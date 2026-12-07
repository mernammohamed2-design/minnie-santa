// Vercel serverless function: POST /api/submit
// Sends one email through Resend. All secrets come from environment variables.
const data = require('../data/messages.json');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.TO_EMAIL || 'mirnammohamed2@gmail.com';
  const from = process.env.FROM_EMAIL || 'Minnie Santa <onboarding@resend.dev>';
  if (!apiKey) return res.status(500).json({ ok: false, error: 'Email service is not configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'Bad request' });

  const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const door = data.doors.find((d) => d.id === Number(body.doorId));
  const num = Number(body.messageNumber);
  const key = String(body.key || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);

  // Door title and Arabic message are looked up on the server, so the email always has the exact text.
  if (!name || !door || !Number.isInteger(num) || num < 1 || num > door.messages.length || key.length < 8) {
    return res.status(400).json({ ok: false, error: 'Invalid submission' });
  }
  const message = door.messages[num - 1];

  const when = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full', timeStyle: 'long', timeZone: process.env.TIMEZONE || 'Africa/Cairo'
  }).format(new Date());

  const text =
`A new visitor completed the Minnie Santa experience!

Visitor Name: ${name}

Selected Door: ${door.title}

Selected Message Number: ${num}

Selected Message:
${message}

Date & Time: ${when}
`;

  const html =
`<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;background:#fff8ef;border:2px solid #e5b34c;border-radius:16px;color:#5a1424">
<h2 style="color:#b3122f;margin-top:0">A new visitor completed the Minnie Santa experience! 🎀</h2>
<p><b>Visitor Name:</b> ${esc(name)}</p>
<p><b>Selected Door:</b> ${esc(door.title)}</p>
<p><b>Selected Message Number:</b> ${num}</p>
<p><b>Selected Message:</b></p>
<div dir="rtl" style="font-size:22px;line-height:2;background:#fff;border:1px solid #f8b8cb;border-radius:12px;padding:14px;text-align:right">${esc(message)}</div>
<p><b>Date &amp; Time:</b> ${esc(when)}</p>
</div>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `minnie-${key}` // retries of the same visit never send a second email
      },
      body: JSON.stringify({ from, to: [to], subject: 'New Minnie Santa Visitor! 🎅🏻🎄', text, html })
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return res.status(502).json({ ok: false, error: 'Email failed' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Send failed', e);
    return res.status(502).json({ ok: false, error: 'Email failed' });
  }
};
