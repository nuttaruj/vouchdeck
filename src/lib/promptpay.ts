import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

export function normalizePromptPayId(rawId: string): string {
  const digits = rawId.replace(/\D/g, "");
  // Valid Thai PromptPay IDs: 10-digit mobile, 13-digit National/Tax ID, or 15-digit e-Wallet
  if (digits.length === 10 || digits.length === 13 || digits.length === 15) {
    return digits;
  }
  return "";
}

export function buildPromptPayPayload(
  promptPayId: string,
  amount: number
): string | null {
  const normalized = normalizePromptPayId(promptPayId);
  if (!normalized) return null;

  const validAmount =
    Number.isFinite(amount) && amount > 0
      ? Math.round(amount * 100) / 100
      : undefined;

  return generatePayload(normalized, { amount: validAmount });
}

export async function generatePromptPayQrDataUrl(
  promptPayId: string,
  amount: number
): Promise<{ payload: string | null; dataUrl: string | null }> {
  const payload = buildPromptPayPayload(promptPayId, amount);
  if (!payload) {
    return { payload: null, dataUrl: null };
  }

  const dataUrl = await QRCode.toDataURL(payload, {
    width: 240,
    margin: 1,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });

  return { payload, dataUrl };
}
