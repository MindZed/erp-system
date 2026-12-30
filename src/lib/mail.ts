// src/lib/mail.ts

import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const SENDER_NAME = "MindZed Technologies";
const SENDER_EMAIL = "hello@mindzed.tech";
const SENDER_ADDRESS = `${SENDER_NAME} <${SENDER_EMAIL}>`;

// Production URLs (strictly no localhost)
const APP_URL = "https://infinity.mindzed.tech";
const LOGIN_URL = `${APP_URL}/login`;
const DASHBOARD_URL = `${APP_URL}/dashboard`;
const LOGO_URL = `${APP_URL}/logos/MindZedLogo.png`;

/**
 * Common HTML email header with official MindZed logo
 */
function getEmailHeader() {
  return `
    <div style="text-align: center; padding-bottom: 24px; border-bottom: 1px solid #27272a; margin-bottom: 28px;">
      <a href="${APP_URL}" target="_blank" style="text-decoration: none; display: inline-block;">
        <img src="${LOGO_URL}" alt="MindZed Technologies" width="160" style="display: block; height: auto; max-height: 46px; border: 0; margin: 0 auto;" />
      </a>
    </div>
  `;
}

/**
 * Common HTML email footer
 */
function getEmailFooter() {
  return `
    <div style="margin-top: 36px; padding-top: 24px; border-top: 1px solid #27272a; text-align: center;">
      <p style="color: #ed1c24; font-size: 11px; font-weight: 800; letter-spacing: 2px; margin: 0 0 6px 0; text-transform: uppercase;">
        MINDZED TECHNOLOGIES
      </p>
      <p style="color: #71717a; font-size: 11px; margin: 0 0 4px 0;">
        Enterprise Operations &bull; Infinity ERP Command Portal
      </p>
      <p style="color: #52525b; font-size: 11px; margin: 0;">
        35 Hara Chand Mukherjee Lane, Howrah 711101 &bull; <a href="https://mindzed.tech" target="_blank" style="color: #a1a1aa; text-decoration: none;">mindzed.tech</a>
      </p>
      <p style="color: #3f3f46; font-size: 10px; margin-top: 12px; margin-bottom: 0;">
        This is an automated system transmission from ${SENDER_EMAIL}.
      </p>
    </div>
  `;
}

// ==========================================
// 1. FORGOT PASSWORD / OTP CLEARANCE CODE
// ==========================================
export const sendPasswordResetEmail = async (email: string, token: string) => {
  try {
    const { data, error } = await resend.emails.send({
      from: SENDER_ADDRESS,
      replyTo: SENDER_EMAIL,
      to: email,
      subject: 'MINDZED SECURITY: Password Reset Clearance Code',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0c0e; color: #ffffff; padding: 32px 16px;">
          <div style="background-color: #14161b; border: 1px solid #27272a; border-radius: 16px; max-width: 540px; margin: 0 auto; padding: 36px 32px;">
            
            ${getEmailHeader()}

            <div style="text-align: center; margin-bottom: 24px;">
              <span style="display: inline-block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #ed1c24; background-color: rgba(237, 28, 36, 0.12); padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(237, 28, 36, 0.3);">
                SECURITY IDENTITY VERIFICATION
              </span>
              <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 16px 0 8px 0; letter-spacing: -0.5px;">
                Password Reset Request
              </h1>
              <p style="color: #a1a1aa; font-size: 14px; line-height: 1.5; margin: 0;">
                A request for password reset has been initiated for your account (<strong style="color: #ffffff;">${email}</strong>). Use the one-time security clearance key below:
              </p>
            </div>
            
            <div style="margin: 28px 0; padding: 24px 16px; background-color: #090a0d; border: 1px dashed #ed1c24; border-radius: 12px; text-align: center;">
              <p style="color: #71717a; font-size: 10px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; margin: 0 0 8px 0;">
                6-Digit Clearance Key
              </p>
              <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 34px; font-weight: 900; letter-spacing: 10px; color: #ffffff;">
                ${token}
              </div>
              <p style="color: #f87171; font-size: 11px; margin: 8px 0 0 0; font-weight: 600;">
                Valid for 15 minutes only
              </p>
            </div>

            <div style="text-align: center; margin-bottom: 28px;">
              <a href="${LOGIN_URL}" target="_blank" style="display: inline-block; padding: 13px 28px; background-color: #ed1c24; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; border-radius: 8px;">
                Open MindZed Portal
              </a>
            </div>

            <div style="background-color: rgba(239, 68, 68, 0.08); padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.25);">
              <p style="margin: 0; font-size: 12px; color: #fca5a5; line-height: 1.5;">
                <strong>Security Notice:</strong> If you did not request this password reset, your credentials remain secure. No changes have been made to your account.
              </p>
            </div>

            ${getEmailFooter()}

          </div>
        </div>
      `
    });

    if (error) {
      console.error("[Mail] RESEND_PASSWORD_RESET_ERROR:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("[Mail] MAIL_SYSTEM_CRASH:", error);
    return { success: false };
  }
};

// ==========================================
// 2. ONBOARDING EMAIL FOR NEW USERS (Admin/HR)
// ==========================================
export const sendOnboardingEmail = async (
  email: string,
  name: string,
  tempPassword: string,
  roleLabel: string = "Team Member"
) => {
  try {
    const { data, error } = await resend.emails.send({
      from: SENDER_ADDRESS,
      replyTo: SENDER_EMAIL,
      to: email,
      subject: 'WELCOME TO MINDZED ERP: Your Account Credentials',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0c0e; color: #ffffff; padding: 32px 16px;">
          <div style="background-color: #14161b; border: 1px solid #27272a; border-radius: 16px; max-width: 560px; margin: 0 auto; padding: 36px 32px;">
            
            ${getEmailHeader()}

            <div style="text-align: center; margin-bottom: 24px;">
              <span style="display: inline-block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #ed1c24; background-color: rgba(237, 28, 36, 0.12); padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(237, 28, 36, 0.3);">
                OFFICIAL ONBOARDING
              </span>
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 16px 0 8px 0; letter-spacing: -0.5px;">
                Welcome to MindZed ERP
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #e4e4e7; margin: 0;">
                Hello <strong>${name}</strong>, your enterprise account has been provisioned with the role of <strong style="color: #ffffff;">${roleLabel}</strong>.
              </p>
            </div>
            
            <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin-bottom: 20px;">
              You have been granted access to the official <strong>MindZed ERP Command Center</strong>. Use your temporary credentials below to sign in:
            </p>
            
            <div style="margin: 0 auto 28px auto; padding: 20px 24px; background-color: #090a0d; border: 1px dashed #ed1c24; border-radius: 12px; text-align: left;">
              <p style="font-size: 11px; color: #71717a; text-transform: uppercase; margin: 0 0 4px 0; font-weight: 800; letter-spacing: 1px;">
                Portal Login ID (Email)
              </p>
              <p style="font-size: 15px; font-weight: 700; color: #ffffff; font-family: 'SFMono-Regular', Consolas, monospace; margin: 0 0 16px 0;">
                ${email}
              </p>

              <p style="font-size: 11px; color: #71717a; text-transform: uppercase; margin: 0 0 4px 0; font-weight: 800; letter-spacing: 1px;">
                Temporary Secret Key
              </p>
              <p style="font-size: 20px; font-weight: 800; letter-spacing: 2px; color: #ffffff; font-family: 'SFMono-Regular', Consolas, monospace; margin: 0; user-select: all;">
                ${tempPassword}
              </p>
            </div>

            <div style="text-align: center; margin-bottom: 32px;">
              <a href="${LOGIN_URL}" target="_blank" style="display: inline-block; padding: 14px 34px; background-color: #ed1c24; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; border-radius: 8px;">
                Sign In to MindZed ERP
              </a>
            </div>

            <div style="background-color: #1a1d24; padding: 20px 22px; border-radius: 10px; border-left: 4px solid #ed1c24; margin-bottom: 20px;">
              <h3 style="margin: 0 0 10px 0; font-size: 12px; color: #ffffff; text-transform: uppercase; letter-spacing: 1px; font-weight: 800;">
                Mandatory First-Login Security Steps
              </h3>
              <ol style="margin: 0; padding-left: 18px; font-size: 13px; color: #d4d4d8; line-height: 1.7;">
                <li style="margin-bottom: 6px;">
                  Open the portal at <a href="${LOGIN_URL}" target="_blank" style="color: #f87171; text-decoration: none; font-weight: 600;">infinity.mindzed.tech/login</a>.
                </li>
                <li style="margin-bottom: 6px;">
                  Sign in using your email and temporary password above.
                </li>
                <li>
                  You will be prompted to set a permanent, confidential password immediately to unlock full terminal capabilities.
                </li>
              </ol>
            </div>

            <div style="background-color: rgba(239, 68, 68, 0.08); padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.25);">
              <p style="margin: 0; font-size: 12px; color: #fca5a5; line-height: 1.5;">
                <strong>Security Reminder:</strong> Never share your temporary password or login credentials with anyone. MindZed Administrators will never request your password.
              </p>
            </div>
            
            ${getEmailFooter()}

          </div>
        </div>
      `
    });

    if (error) {
      console.error("[Mail] RESEND_ONBOARDING_ERROR:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("[Mail] MAIL_SYSTEM_CRASH:", error);
    return { success: false };
  }
};

// ==========================================
// 3. WELCOME & PASSWORD CHANGED CONFIRMATION
// ==========================================
export const sendPasswordChangeWelcomeEmail = async (
  email: string,
  name: string,
  wasFirstLogin: boolean = true
) => {
  try {
    const title = wasFirstLogin
      ? "Account Secured & Activated"
      : "Password Successfully Updated";
    const subtitle = wasFirstLogin
      ? "Your temporary credentials have been rotated and your permanent account is now fully active."
      : "The security password for your MindZed ERP account has been successfully updated.";

    const { data, error } = await resend.emails.send({
      from: SENDER_ADDRESS,
      replyTo: SENDER_EMAIL,
      to: email,
      subject: wasFirstLogin
        ? 'Welcome to MindZed ERP: Your Account is Now Secured'
        : 'SECURITY ALERT: Password Updated Successfully',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0c0e; color: #ffffff; padding: 32px 16px;">
          <div style="background-color: #14161b; border: 1px solid #27272a; border-radius: 16px; max-width: 560px; margin: 0 auto; padding: 36px 32px;">
            
            ${getEmailHeader()}

            <div style="text-align: center; margin-bottom: 24px;">
              <span style="display: inline-block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #10b981; background-color: rgba(16, 185, 129, 0.12); padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(16, 185, 129, 0.3);">
                &bull; CREDENTIALS SECURED
              </span>
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 16px 0 8px 0; letter-spacing: -0.5px;">
                ${title}
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #e4e4e7; margin: 0;">
                Hello <strong>${name}</strong>,
              </p>
              <p style="font-size: 14px; line-height: 1.6; color: #a1a1aa; margin-top: 6px; margin-bottom: 0;">
                ${subtitle}
              </p>
            </div>

            <div style="margin: 28px 0; padding: 22px 24px; background-color: #090a0d; border: 1px solid #27272a; border-radius: 12px; text-align: left;">
              <div style="display: flex; align-items: center; margin-bottom: 12px;">
                <span style="color: #10b981; font-size: 16px; font-weight: 900; margin-right: 8px;">&#10003;</span>
                <span style="font-size: 13px; font-weight: 700; color: #ffffff;">Permanent Password Activated</span>
              </div>
              <p style="font-size: 13px; color: #a1a1aa; line-height: 1.6; margin: 0;">
                Your MindZed account (<strong style="color: #ffffff;">${email}</strong>) has successfully cleared all mandatory security rotations. You now have uninterrupted access to the Infinity ERP command portal.
              </p>
            </div>

            <div style="text-align: center; margin-bottom: 32px;">
              <a href="${DASHBOARD_URL}" target="_blank" style="display: inline-block; padding: 14px 34px; background-color: #ed1c24; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; border-radius: 8px;">
                Launch MindZed Dashboard
              </a>
            </div>

            <div style="background-color: #1a1d24; padding: 20px 22px; border-radius: 10px; border-left: 4px solid #10b981; margin-bottom: 20px;">
              <h3 style="margin: 0 0 10px 0; font-size: 12px; color: #ffffff; text-transform: uppercase; letter-spacing: 1px; font-weight: 800;">
                Quick-Start Tips
              </h3>
              <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #d4d4d8; line-height: 1.7;">
                <li>Access your active projects, tasks, and deliverables from the left navigation rail.</li>
                <li>Keep your profile information and contact details up-to-date in My Profile.</li>
                <li>All actions are tracked in real-time security audit trails for enterprise transparency.</li>
              </ul>
            </div>

            <div style="background-color: rgba(239, 68, 68, 0.08); padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.25);">
              <p style="margin: 0; font-size: 12px; color: #fca5a5; line-height: 1.5;">
                <strong>Did not make this change?</strong> If you did not authorize or perform this password update, immediately contact system administration at <a href="mailto:hello@mindzed.tech" style="color: #f87171; text-decoration: none;">hello@mindzed.tech</a> to freeze your account.
              </p>
            </div>
            
            ${getEmailFooter()}

          </div>
        </div>
      `
    });

    if (error) {
      console.error("[Mail] RESEND_PASSWORD_CHANGE_WELCOME_ERROR:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("[Mail] MAIL_SYSTEM_CRASH:", error);
    return { success: false };
  }
};

// ==========================================
// 4. OUTREACH EMAIL FOR LEADS
// ==========================================
export const sendLeadOutreachEmail = async ({
  to,
  cc,
  bcc,
  subject,
  body,
  leadName,
  attachments,
}: {
  to: string | string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  leadName?: string;
  attachments?: Array<{ filename?: string; content?: Buffer | string; path?: string }>;
}): Promise<{ success: boolean; messageId?: string; error?: string }> => {
  try {
    const formattedHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #18181b; line-height: 1.6;">
        <div style="margin-bottom: 20px;">
          <a href="https://mindzed.tech" target="_blank" style="text-decoration: none;">
            <img src="${LOGO_URL}" alt="MindZed Technologies" width="140" style="display: block; height: auto; max-height: 40px; border: 0;" />
          </a>
        </div>
        <div style="white-space: pre-wrap; font-size: 15px; color: #27272a;">
${body.replace(/</g, "&lt;").replace(/>/g, "&gt;")}
        </div>
        <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 28px 0;" />
        <div style="font-size: 12px; color: #71717a;">
          <p style="margin: 0; font-weight: bold; color: #18181b;">MindZed Technologies</p>
          <p style="margin: 2px 0 0 0;">35 Hara Chand Mukherjee Lane, Howrah 711101</p>
          <p style="margin: 2px 0 0 0;">Phone &amp; WhatsApp: +91 62905 09865 | hello@mindzed.tech</p>
          <p style="margin: 4px 0 0 0;"><a href="https://mindzed.tech" target="_blank" style="color: #ed1c24; text-decoration: none; font-weight: bold;">mindzed.tech</a></p>
        </div>
      </div>
    `;

    const toAddresses = Array.isArray(to) ? to : [to];

    const { data, error } = await resend.emails.send({
      from: SENDER_ADDRESS,
      replyTo: SENDER_EMAIL,
      to: toAddresses,
      cc: cc && cc.length > 0 ? cc : undefined,
      bcc: bcc?.length ? bcc : undefined,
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
