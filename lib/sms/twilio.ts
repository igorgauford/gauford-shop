/**
 * Envio de SMS via Twilio (API REST, sem SDK). Só ativa quando as
 * variáveis TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN e TWILIO_FROM
 * (número) ou TWILIO_MESSAGING_SERVICE_SID estão no ambiente.
 * Sem configuração, a recuperação por SMS simplesmente não é
 * oferecida — nada é simulado.
 */

export function isSmsConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      (process.env.TWILIO_FROM || process.env.TWILIO_MESSAGING_SERVICE_SID),
  );
}

export async function sendSms(toE164: string, body: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID || "";
  const token = process.env.TWILIO_AUTH_TOKEN || "";
  if (!sid || !token) return false;

  const form = new URLSearchParams({ To: toE164, Body: body });
  const messagingService = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (messagingService) {
    form.set("MessagingServiceSid", messagingService);
  } else if (process.env.TWILIO_FROM) {
    form.set("From", process.env.TWILIO_FROM);
  } else {
    return false;
  }

  try {
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}
