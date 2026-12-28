const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const ipRequests = new Map();

const ALLOWED_RESPONSES = new Set(["YES", "MORE TIME", "NO"]);

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = ipRequests.get(ip) || [];
  const recent = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    ipRequests.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipRequests.set(ip, recent);
  return false;
}

function sanitizeText(value, maxLen = 4000) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      ok: false,
      error: "Too many attempts right now. Please wait a few minutes and try again."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
    }
  }

  if (!body || typeof body !== "object") {
    return res.status(400).json({ ok: false, error: "Request body is required." });
  }

  // Honeypot spam protection
  if (sanitizeText(body.website, 100).length > 0) {
    return res.status(400).json({ ok: false, error: "Invalid submission." });
  }

  // Mandatory explicit consent
  if (body.consent !== true) {
    return res.status(400).json({
      ok: false,
      error: "Consent is required before sending your message."
    });
  }

  const message = sanitizeText(body.message, 4000);
  if (!message) {
    return res.status(400).json({
      ok: false,
      error: "Please write a message before submitting."
    });
  }

  const rawResponse = sanitizeText(body.selectedResponse, 32).toUpperCase();
  const selectedResponse = ALLOWED_RESPONSES.has(rawResponse) ? rawResponse : "NOT SPECIFIED";
  const senderName = sanitizeText(body.name, 120);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: "Email service is not configured on the server (missing RESEND_API_KEY)."
    });
  }

  const recipientEmail = process.env.RECIPIENT_EMAIL || "rnore5867@gmail.com";
  const fromEmail = process.env.FROM_EMAIL || "A Little World <onboarding@resend.dev>";

  const submittedAt = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short"
  });

  const html = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 26px; background: #fff9fc; border: 1px solid #f2cfe0; border-radius: 18px; color: #392237;">
      <h2 style="margin-top: 0; color: #b83a66;">💌 A New Message From Saranya</h2>
      <p style="font-size: 14px; color: #684d65;">Sent privately with her consent on <strong>${escapeHtml(submittedAt)} (IST)</strong></p>

      <div style="margin: 16px 0; padding: 14px 16px; background: #ffffff; border-radius: 12px; border: 1px solid #f1dce8;">
        <p style="margin: 0 0 6px; font-size: 13px; color: #8c7089; text-transform: uppercase; letter-spacing: 0.06em;">Selected Response</p>
        <p style="margin: 0; font-size: 16px; font-weight: bold; color: #b83a66;">${escapeHtml(selectedResponse)}</p>
      </div>

      <div style="margin: 16px 0; padding: 14px 16px; background: #ffffff; border-radius: 12px; border: 1px solid #f1dce8;">
        <p style="margin: 0 0 6px; font-size: 13px; color: #8c7089; text-transform: uppercase; letter-spacing: 0.06em;">Name</p>
        <p style="margin: 0; font-size: 15px;">${senderName ? escapeHtml(senderName) : '<span style="color:#8c7089;font-style:italic;">(Not provided)</span>'}</p>
      </div>

      <div style="margin: 16px 0; padding: 16px; background: #ffffff; border-radius: 12px; border: 1px solid #f1dce8;">
        <p style="margin: 0 0 8px; font-size: 13px; color: #8c7089; text-transform: uppercase; letter-spacing: 0.06em;">Her Message</p>
        <p style="margin: 0; font-size: 15px; line-height: 1.7;">${escapeHtml(message).replace(/\n/g, "<br />")}</p>
      </div>
    </div>
  `;

  const text = [
    "💌 A New Message From Saranya",
    `Submitted: ${submittedAt} (IST)`,
    `Selected Response: ${selectedResponse}`,
    `Name: ${senderName || "(Not provided)"}`,
    "",
    "Her Message:",
    message
  ].join("\n");

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject: "💌 A New Message From Saranya",
        html,
        text
      })
    });

    const resendData = await resendResponse.json().catch(() => ({}));

    if (!resendResponse.ok || !resendData.id) {
      return res.status(502).json({
        ok: false,
        error: resendData.message || "Email provider could not deliver the message right now. Please try again."
      });
    }

    return res.status(200).json({ ok: true, id: resendData.id });
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Unable to reach email service. Please try again in a moment."
    });
  }
};
