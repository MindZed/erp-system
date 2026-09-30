// src/lib/mail.ts

import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendPasswordResetEmail = async (email: string, token: string) => {
  try {
    const { data, error } = await resend.emails.send({
      from: 'MindZed Systems <security@mindzed.tech>', 
      to: email,
      subject: 'TACTICAL OVERRIDE: Clearance Code',
      html: `
        <div style="font-family: 'Inter', sans-serif; background-color: #2a2828; color: #ffffff; padding: 40px; text-align: center; border: 1px solid #333; border-radius: 24px; max-width: 500px; margin: auto;">
          <h1 style="color: #ed1c24; font-size: 24px; font-weight: 900; text-transform: uppercase; margin-bottom: 20px;">Identity Verification</h1>
          <p style="color: #ffffff; font-size: 14px; line-height: 1.5;">A request for password override has been initiated for your terminal. Use the following clearance code:</p>
          
          <div style="margin: 30px 0; padding: 20px; background: #111; border: 1px dashed #ffffff; border-radius: 12px;">
            <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #ffffff;">${token}</span>
          </div>
          
          <p style="color: #ffffff; font-size: 11px; font-style: italic;">Code expires in 15 minutes. If you did not authorize this, please contact system admin.</p>
          <div style="margin-top: 30px; border-top: 1px solid #222; padding-top: 20px;">
            <p style="color: #ed1c24; font-size: 9px; font-weight: bold; letter-spacing: 3px;">MINDZED COMMAND CENTER &copy; 2026</p>
          </div>
        </div>
      `
    });

    if (error) {
      console.error("RESEND_ERROR:", error);
      return { success: false };
    }

    return { success: true };
  } catch (error) {
    console.error("MAIL_SYSTEM_CRASH:", error);
    return { success: false };
  }
};

// ==========================================
// NEW: ONBOARDING EMAIL FOR NEW USERS
// ==========================================
export const sendOnboardingEmail = async (email: string, name: string, tempPassword: string) => {
  // Ensure to update this URL to your actual production domain when deployed
  const loginUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://infinity.mindzed.tech/login';

  try {
    const { data, error } = await resend.emails.send({
      from: 'MindZed Systems <security@mindzed.tech>', 
      to: email,
      subject: 'WELCOME TO MINDZED: System Access Granted',
      html: `
        <div style="font-family: 'Inter', sans-serif; background-color: #18181b; color: #ffffff; padding: 40px; border: 1px solid #27272a; border-radius: 16px; max-width: 550px; margin: auto;">
          
          <h1 style="color: #ed1c24; font-size: 22px; font-weight: 900; text-transform: uppercase; margin-bottom: 24px; text-align: center; letter-spacing: 1px;">
            System Access Granted
          </h1>
          
          <p style="font-size: 15px; line-height: 1.6; color: #e4e4e7;">
            Welcome to MindZed Infinity, Operator <strong>${name}</strong>.
          </p>
          
          <p style="font-size: 15px; line-height: 1.6; color: #e4e4e7; margin-bottom: 30px;">
            Your terminal access has been provisioned. Below is your temporary clearance key. Please copy this key to securely access the system.
          </p>
          
          <div style="margin: 0 auto 30px auto; padding: 20px; background: #000000; border: 1px dashed #ed1c24; border-radius: 8px; text-align: center; max-width: 300px;">
            <p style="font-size: 10px; color: #a1a1aa; text-transform: uppercase; margin: 0 0 8px 0; font-weight: bold; letter-spacing: 1px;">Temporary Key</p>
            <span style="font-size: 24px; font-weight: 700; letter-spacing: 3px; color: #ffffff; font-family: monospace; user-select: all;">${tempPassword}</span>
          </div>

          <div style="text-align: center; margin-bottom: 40px;">
            <a href="${loginUrl}" style="display: inline-block; padding: 14px 32px; background-color: #ed1c24; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; border-radius: 8px;">
              Access Command Center
            </a>
          </div>

          <div style="background-color: #27272a; padding: 24px; border-radius: 8px; border-left: 4px solid #ed1c24;">
            <h3 style="margin: 0 0 12px 0; font-size: 13px; color: #ffffff; text-transform: uppercase; letter-spacing: 1px;">Mandatory Security Protocol</h3>
            <ol style="margin: 0; padding-left: 16px; font-size: 13px; color: #a1a1aa; line-height: 1.6;">
              <li style="margin-bottom: 8px;">Log in using the temporary key provided above.</li>
              <li style="margin-bottom: 8px;">Navigate to the <strong>Security Protocol</strong> sector via the top-right user menu.</li>
              <li style="margin-bottom: 8px;">Scroll down to the <strong>Credential Modification Interface</strong>.</li>
              <li>Enter your temporary key as the "Current Secret Key", then establish a permanent, secure password.</li>
            </ol>
          </div>
          
          <div style="margin-top: 40px; border-top: 1px solid #27272a; padding-top: 20px; text-align: center;">
            <p style="color: #ed1c24; font-size: 10px; font-weight: bold; letter-spacing: 2px; margin: 0;">MINDZED COMMAND CENTER &copy; ${new Date().getFullYear()}</p>
            <p style="color: #71717a; font-size: 10px; margin-top: 8px;">This is an automated system transmission. Do not reply.</p>
          </div>

        </div>
      `
    });

    if (error) {
      console.error("RESEND_ONBOARDING_ERROR:", error);
      return { success: false };
    }

    return { success: true };
  } catch (error) {
    console.error("MAIL_SYSTEM_CRASH:", error);
    return { success: false };
  }
};

// ==========================================
// OUTREACH EMAIL FOR LEADS
// ==========================================
export const sendLeadOutreachEmail = async ({
  to,
  cc,
  subject,
  body,
  leadName,
  attachments,
}: {
  to: string | string[];
  cc?: string[];
  subject: string;
  body: string;
  leadName?: string;
  attachments?: Array<{ filename?: string; content?: Buffer | string; path?: string }>;
}): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    const formattedHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #18181b; line-height: 1.6;">
        <div style="white-space: pre-wrap; font-size: 15px; color: #27272a;">
${body.replace(/</g, "&lt;").replace(/>/g, "&gt;")}
        </div>
        <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 28px 0;" />
        <div style="font-size: 12px; color: #71717a;">
          <p style="margin: 0; font-weight: bold; color: #18181b;">MindZed Technologies</p>
          <p style="margin: 2px 0 0 0;">35 Hara Chand Mukherjee Lane, Howrah 711101</p>
          <p style="margin: 2px 0 0 0;">Phone &amp; WhatsApp: +91 62905 09865 | hello@mindzed.tech</p>
          <p style="margin: 4px 0 0 0;"><a href="https://mindzed.tech" style="color: #ed1c24; text-decoration: none; font-weight: bold;">mindzed.tech</a></p>
        </div>
      </div>
    `;

    const toAddresses = Array.isArray(to) ? to : [to];

    const { data, error } = await resend.emails.send({
      from: 'MindZed Technologies <hello@mindzed.tech>',
      to: toAddresses,
      cc: cc && cc.length > 0 ? cc : undefined,
      replyTo: 'hello@mindzed.tech',
      subject,
      text: body,
      html: formattedHtml,
      attachments,
    });

    if (error) {
      console.error("[Mail] Resend lead email error:", error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id };
  } catch (err: any) {
    console.error("[Mail] Unexpected outreach email failure:", err);
    return { success: false, error: err?.message || "Failed to send email" };
  }
};