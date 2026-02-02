// src/lib/mail.ts

import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendPasswordResetEmail = async (email: string, token: string) => {
  try {
    const { data, error } = await resend.emails.send({
      from: 'MindZed Systems <onboarding@resend.dev>', 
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