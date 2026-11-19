import { createTransport } from "nodemailer";
import type { LockerMode } from "./types";

type QuitEmailInput = {
  to: string;
  name: string;
  mode: LockerMode;
  courseTitle?: string;
  sourceTitle?: string;
};

type QuitEmailResult = {
  sent: boolean;
  message: string;
};

const EMAIL_ADDRESS = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Email failures must never prevent the quit/unlock flow from completing. */
export async function sendQuitEmail(
  input: QuitEmailInput,
): Promise<QuitEmailResult> {
  const to = input.to.trim();

  if (!to) {
    return {
      sent: false,
      message: "No accountability email was set. The box still opened.",
    };
  }

  if (!EMAIL_ADDRESS.test(to)) {
    return {
      sent: false,
      message: "The accountability email is not valid. The box still opened.",
    };
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  // Google displays app passwords in groups separated by spaces.
  const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const useGmail = Boolean(gmailUser || gmailPassword);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.QUIT_EMAIL_FROM?.trim();
  const configured = useGmail
    ? Boolean(gmailUser && EMAIL_ADDRESS.test(gmailUser) && gmailPassword)
    : Boolean(apiKey && resendFrom);

  if (!configured) {
    console.warn("[quit] Accountability email is not configured.");
    return {
      sent: false,
      message:
        "The box opened, but email isn't configured. The quit was logged.",
    };
  }

  const sessionLabel = input.mode === "learn" ? "learning" : "test";
  const content = input.courseTitle
    ? `${sessionLabel} session for “${input.courseTitle}”${
        input.sourceTitle ? `, based on “${input.sourceTitle}”` : ""
      }`
    : input.sourceTitle
      ? `${sessionLabel} session based on “${input.sourceTitle}”`
      : `${sessionLabel} session`;

  const subject = input.courseTitle
    ? `Learning Locker: accountability notice — ${input.courseTitle}`
    : "Learning Locker: accountability notice";
  const text = `${input.name} has no discipline and does not care about their education.\n\nThey quit the ${content}.`;
  const html = `
    <div style="font-family: system-ui, sans-serif; line-height: 1.6; color: #16150f;">
      <p><strong>${escapeHtml(input.name)}</strong> has no discipline and does not care about their education.</p>
      <p>They quit the ${escapeHtml(content)}.</p>
    </div>
  `;

  try {
    if (useGmail) {
      const transport = createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: gmailUser!, pass: gmailPassword! },
        dnsTimeout: 5_000,
        connectionTimeout: 5_000,
        greetingTimeout: 5_000,
        socketTimeout: 8_000,
        disableFileAccess: true,
        disableUrlAccess: true,
      });

      try {
        const result = await transport.sendMail({
          // Gmail sends as the signed-in account, regardless of old Resend settings.
          from: { name: "Learning Locker", address: gmailUser! },
          to: { name: "", address: to },
          subject,
          text,
          html,
        });
        if (!result.accepted.length) {
          throw new Error("Gmail did not accept the recipient.");
        }
      } finally {
        transport.close();
      }
    } else {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [to],
          subject,
          text,
          html,
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        throw new Error(`Resend rejected the email (${response.status}).`);
      }
    }

    return {
      sent: true,
      message: `Accountability email sent to ${to}.`,
    };
  } catch (error) {
    // Avoid writing credentials, email contents, or provider responses to logs.
    const code =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : "SEND_FAILED";
    console.error(`[quit] ${useGmail ? "Gmail" : "Resend"} email failed (${code}).`);
    return {
      sent: false,
      message:
        "The box opened, but the accountability email couldn't be sent.",
    };
  }
}
