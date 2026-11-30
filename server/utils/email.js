// server/utils/email.js — Brevo (Sendinblue) transactional email
export const sendOTPEmail = async (toEmail, displayName, otp) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error("BREVO_API_KEY not set");

  const senderEmail = process.env.SMTP_USER || "noreply@murmur.app";
  const senderName  = "MurMur";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your MurMur account</title>
</head>
<body style="margin:0;padding:0;background:#0F0F1A;font-family:'Segoe UI',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0F0F1A;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:480px;background:#1A1A2E;border-radius:24px;border:1px solid #2A2A45;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#6C63FF,#9B8FFF);padding:32px 40px;text-align:center;">
              <div style="font-size:28px;font-weight:900;color:#fff;letter-spacing:-0.5px;">
                Mur<span style="color:#E0D9FF;">Mur</span>
              </div>
              <div style="color:rgba(255,255,255,0.8);font-size:13px;margin-top:4px;">Email Verification</div>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px;">
              <p style="margin:0 0 8px;font-size:20px;font-weight:700;color:#E8E6F0;">
                Hey ${displayName || "there"} 👋
              </p>
              <p style="margin:0 0 28px;font-size:14px;color:#9896B0;line-height:1.6;">
                Use the code below to verify your email address. It expires in <strong style="color:#E8E6F0;">5 minutes</strong>.
              </p>
              <div style="background:#0F0F1A;border:2px solid #6C63FF;border-radius:16px;padding:24px;text-align:center;margin:0 0 28px;">
                <div style="letter-spacing:12px;font-size:36px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums;">
                  ${otp}
                </div>
              </div>
              <p style="margin:0 0 8px;font-size:12px;color:#9896B0;line-height:1.6;">
                If you didn't create a MurMur account, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:12px;color:#6B6880;">
                For security, never share this code with anyone.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px;border-top:1px solid #2A2A45;text-align:center;">
              <p style="margin:0;font-size:11px;color:#6B6880;">
                © ${new Date().getFullYear()} MurMur. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "accept":       "application/json",
      "api-key":      apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender:      { name: senderName, email: senderEmail },
      to:          [{ email: toEmail }],
      subject:     `${otp} is your MurMur verification code`,
      textContent: `Your MurMur verification code is: ${otp}\n\nIt expires in 5 minutes.`,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Brevo API error ${res.status}: ${err}`);
  }
};
