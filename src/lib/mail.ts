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
export const sendOnboardingEmail = async (
  email: string,
  name: string,
  tempPassword: string,
  roleLabel: string = "Team Member"
) => {
  const baseAppUrl = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "https://infinity.mindzed.tech").replace(/\/$/, "");
  const loginUrl = `${baseAppUrl}/login`;

  try {
    const { data, error } = await resend.emails.send({
      from: 'MindZed Systems <security@mindzed.tech>',
      to: email,
      subject: 'WELCOME TO MINDZED ERP: Your Account Credentials',
      html: `
        <div style="font-family: 'Inter', sans-serif; background-color: #141416; color: #ffffff; padding: 40px; border: 1px solid #27272a; border-radius: 16px; max-width: 560px; margin: auto;">
          
          <h1 style="color: #ed1c24; font-size: 22px; font-weight: 900; text-transform: uppercase; margin-bottom: 16px; text-align: center; letter-spacing: 1.5px;">
            Welcome to MindZed ERP
          </h1>
          
          <p style="font-size: 15px; line-height: 1.6; color: #e4e4e7;">
            Hello <strong>${name}</strong>,
          </p>
          
          <p style="font-size: 14px; line-height: 1.6; color: #d4d4d8; margin-bottom: 24px;">
            Your official <strong>MindZed ERP</strong> account has been provisioned by Administration/HR with the role of <strong>${roleLabel}</strong>. Use the login credentials below to sign in for the first time:
          </p>
          
          <div style="margin: 0 auto 28px auto; padding: 20px; background: #09090b; border: 1px dashed #ed1c24; border-radius: 10px; text-align: left;">
            <p style="font-size: 11px; color: #a1a1aa; text-transform: uppercase; margin: 0 0 4px 0; font-weight: bold; letter-spacing: 1px;">Login Username (Email)</p>
            <p style="font-size: 15px; font-weight: 700; color: #ffffff; font-family: monospace; margin: 0 0 16px 0;">${email}</p>

            <p style="font-size: 11px; color: #a1a1aa; text-transform: uppercase; margin: 0 0 4px 0; font-weight: bold; letter-spacing: 1px;">Temporary Password</p>
            <p style="font-size: 20px; font-weight: 800; letter-spacing: 2px; color: #ffffff; font-family: monospace; margin: 0; user-select: all;">${tempPassword}</p>
          </div>

          <div style="text-align: center; margin-bottom: 32px;">
            <a href="${loginUrl}" style="display: inline-block; padding: 14px 32px; background-color: #ed1c24; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; border-radius: 8px;">
              Sign In to MindZed ERP
            </a>
          </div>

          <div style="background-color: #27272a; padding: 20px 24px; border-radius: 10px; border-left: 4px solid #ed1c24; margin-bottom: 20px;">
            <h3 style="margin: 0 0 10px 0; font-size: 13px; color: #ffffff; text-transform: uppercase; letter-spacing: 1px;">Mandatory First-Login Security Steps</h3>
            <ol style="margin: 0; padding-left: 18px; font-size: 13px; color: #d4d4d8; line-height: 1.7;">
              <li style="margin-bottom: 6px;">Sign in at <a href="${loginUrl}" style="color: #f87171;">${loginUrl}</a> using your email and temporary password.</li>
              <li style="margin-bottom: 6px;">You will be prompted to navigate to <strong>Update Password</strong> (accessible via the top-right user menu).</li>
              <li>Enter your temporary password under <strong>Current Secret Key</strong> and immediately set a strong personal password.</li>
            </ol>
          </div>

          <div style="background-color: rgba(239, 68, 68, 0.12); padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.35);">
            <p style="margin: 0; font-size: 12px; color: #fca5a5; line-height: 1.5;">
              <strong>Security Warning:</strong> Never share your password, login credentials, or OTPs with anyone—including coworkers or individuals claiming to be IT support. MindZed Administrators will never ask for your password.
            </p>
          </div>
          
          <div style="margin-top: 32px; border-top: 1px solid #27272a; padding-top: 20px; text-align: center;">
            <p style="color: #ed1c24; font-size: 10px; font-weight: bold; letter-spacing: 2px; margin: 0;">MINDZED ERP &copy; ${new Date().getFullYear()}</p>
            <p style="color: #71717a; font-size: 10px; margin-top: 8px;">This is an automated system transmission. Please do not reply.</p>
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