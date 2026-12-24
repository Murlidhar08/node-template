import { createTransport, type SentMessageInfo } from "nodemailer";
import type z from "zod";
import { getAppConfig } from "./app-config";
import { testSmtpSchema } from "./smtp.schema";
import { getTestEmailHtml } from "../templates/email-test";
import { validateSmtpHost } from "./smtp-validation";

async function getSmtpTransporter() {
  const config = await getAppConfig();

  if (!config.smtpHost || !config.smtpPort || !config.smtpUser || !config.smtpPass) {
    throw new Error("SMTP is not enabled");
  }

  validateSmtpHost(config.smtpHost, config.smtpPort);

  return createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort),
    secure: !!config.smtpSecure,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
  });
}

export async function verifySMTP(): Promise<{ success: boolean; error: string | undefined }> {
  try {
    const transporter = await getSmtpTransporter();
    await transporter.verify();
    return { success: true, error: undefined };
  } catch (err: any) {
    console.error("SMTP verification failed", err);
    return { success: false, error: err.message };
  }
}

interface SendMailProps {
  sendTo: string;
  subject: string;
  htmlContent: string;
}

export async function sendMail({ sendTo, subject, htmlContent }: SendMailProps): Promise<{
  success: boolean;
  messageId?: string;
  data: SentMessageInfo | null;
  error?: string;
}> {
  try {
    const config = await getAppConfig();
    const transporter = await getSmtpTransporter();

    const info = await transporter.sendMail({
      from: config.fromEmail ?? "",
      to: sendTo,
      subject,
      html: htmlContent,
    });

    return {
      success: true,
      messageId: info.messageId,
      data: info,
    };
  } catch (error: any) {
    console.error("SMTP send error:", error);
    return {
      success: false,
      error: error.message,
      data: null,
    };
  }
}

export async function testSmtpConfig(data: z.infer<typeof testSmtpSchema>) {
  const validated = testSmtpSchema.parse(data);
  validateSmtpHost(validated.smtpHost, validated.smtpPort);

  const transporter = createTransport({
    host: validated.smtpHost,
    port: validated.smtpPort,
    secure: validated.smtpSecure,
    auth: {
      user: validated.smtpUser,
      pass: validated.smtpPass,
    },
  });

  await transporter.verify();

  const from = validated.fromEmail || validated.smtpUser;
  const emailHtml = getTestEmailHtml(validated);
  await transporter.sendMail({
    from,
    to: validated.toEmail,
    subject: "Test Email - SMTP Configuration Verified",
    html: emailHtml,
  });

  return { success: true };
}
