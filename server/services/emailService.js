import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

let transporter = null;

// Initialize Transporter
async function getTransporter() {
  if (transporter) return transporter;

  // Render Free blocks outbound SMTP (ports 25, 465, 587), which otherwise
  // leaves Nodemailer waiting until its socket timeout. Use an HTTPS mail API
  // such as Resend there instead.
  if (process.env.RENDER === "true" && !process.env.BREVO_API_KEY && !process.env.RESEND_API_KEY) {
    const error = new Error("Email codes cannot be sent from this Render service through Gmail SMTP.");
    error.publicMessage = "This Render service cannot send email through Gmail SMTP. Add BREVO_API_KEY and EMAIL_FROM (or a Resend API key) in Render, then try again.";
    throw error;
  }

  // Check if live SMTP / Gmail credentials are configured
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
    return transporter;
  }

  throw new Error("Email delivery is not configured. Add valid email settings before requesting a verification code.");
}

function parseSender(rawFrom) {
  const trimmed = (rawFrom || "").trim();
  const match = trimmed.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, "") || "SkillVerse",
      email: match[2].trim(),
    };
  }
  return { name: "SkillVerse", email: trimmed };
}

/**
 * Send Professional Verification Code Email matching Image 2
 */
export async function sendOtpEmail(recipientEmail, code) {
  const brevoApiKey = (process.env.BREVO_API_KEY || "").trim();
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const configuredFrom = (process.env.EMAIL_FROM || "").trim();
  const fromAddress = configuredFrom || (resendApiKey ? "onboarding@resend.dev" : process.env.EMAIL_USER);

  const textBody = `Your verification code is: ${code}

This code expires in 10 minutes.

If you did not request this, ignore this email.`;

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; color: #1f1f1f; line-height: 1.6;">
      <h2 style="font-size: 20px; font-weight: 600; margin-bottom: 20px; color: #111827;">Your SkillVerse verification code</h2>
      
      <p style="font-size: 15px; margin: 0 0 16px 0; color: #374151;">
        Your verification code is: <strong style="font-size: 24px; letter-spacing: 2px; color: #4F46E5; display: block; margin: 12px 0;">${code}</strong>
      </p>

      <p style="font-size: 14px; color: #4B5563; margin: 16px 0;">
        This code expires in 10 minutes.
      </p>

      <p style="font-size: 13px; color: #9CA3AF; margin-top: 24px; border-top: 1px solid #E5E7EB; padding-top: 16px;">
        If you did not request this, ignore this email.
      </p>
    </div>
  `;

  try {
    if (brevoApiKey) {
      const sender = parseSender(configuredFrom || process.env.EMAIL_USER);
      if (!sender.email) {
        const error = new Error("EMAIL_FROM is required when using BREVO_API_KEY.");
        error.publicMessage = "Set EMAIL_FROM in Render to your verified Brevo sender email, then try again.";
        throw error;
      }

      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoApiKey,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender,
          to: [{ email: recipientEmail }],
          subject: "Your SkillVerse verification code",
          textContent: textBody,
          htmlContent: htmlBody,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        const providerDetail = errBody?.message || errBody?.code || "";
        console.error(`Brevo rejected email (HTTP ${response.status}):`, providerDetail);

        const error = new Error(`Brevo rejected the request (HTTP ${response.status}): ${providerDetail}`);
        if (response.status === 401) {
          error.publicMessage = "Brevo rejected the API key (HTTP 401). Update BREVO_API_KEY in Render and redeploy.";
        } else if (response.status === 400 || response.status === 403) {
          error.publicMessage = "Brevo rejected the sender or request. Verify EMAIL_FROM under Senders in Brevo and try again.";
        } else {
          error.publicMessage = `The email provider rejected this request (HTTP ${response.status}). Check BREVO_API_KEY and EMAIL_FROM in Render.`;
        }
        throw error;
      }

      return { success: true, message: `Verification code sent to ${recipientEmail}` };
    }

    if (resendApiKey) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress || "onboarding@resend.dev",
          to: [recipientEmail],
          subject: "Your SkillVerse verification code",
          text: textBody,
          html: htmlBody,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        const providerDetail = errBody?.message || errBody?.name || "";
        console.error(`Resend rejected email (HTTP ${response.status}):`, providerDetail);

        const error = new Error(`Resend rejected the request (HTTP ${response.status}): ${providerDetail}`);
        const lowerDetail = providerDetail.toLowerCase();
        if (response.status === 401) {
          error.publicMessage = "Resend rejected the API key (HTTP 401). Update RESEND_API_KEY in Render and redeploy.";
        } else if (response.status === 403 && (lowerDetail.includes("only send testing emails") || lowerDetail.includes("verify a domain"))) {
          error.publicMessage = "Resend is in testing mode (HTTP 403) and can only send to your own Resend account email until you verify a domain and set EMAIL_FROM in Render.";
        } else if (response.status === 403 && lowerDetail.includes("domain is not verified")) {
          error.publicMessage = "The EMAIL_FROM domain is not verified in Resend (HTTP 403). Verify the domain in Resend or use onboarding@resend.dev for testing.";
        } else {
          error.publicMessage = `The email provider rejected this request (HTTP ${response.status}). Check the Resend API key and sender address in Render.`;
        }
        throw error;
      }
      return { success: true, message: `Verification code sent to ${recipientEmail}` };
    }

    const mailTransporter = await getTransporter();
    const info = await mailTransporter.sendMail({
      from: fromAddress,
      to: recipientEmail,
      subject: "Your SkillVerse verification code",
      text: textBody,
      html: htmlBody,
    });

    console.log(`\n======================================================`);
    console.log(`✉️  Verification email successfully dispatched!`);
    console.log("✉️ Verification email dispatched.");
    if (nodemailer.getTestMessageUrl && info) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) console.log(`🔗 Ethereal Preview URL: ${previewUrl}`);
    }
    console.log(`======================================================\n`);

    return {
      success: true,
      code,
      message: `Verification code sent to ${recipientEmail}`,
    };
  } catch (err) {
    console.error("Error sending verification email:", err);
    if (err.publicMessage) throw err;
    const error = new Error("Could not deliver the verification email.");
    error.publicMessage = err.name === "TimeoutError" || err.name === "AbortError"
      ? "The email provider took too long to respond. Please try again in a moment."
      : "Could not deliver the verification email. Check the email settings and try again.";
    throw error;
  }
}

export default {
  sendOtpEmail,
};
