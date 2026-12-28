/**
 * The number in international form ("+96170123456"), or null when it can't be one.
 * Numbers typed without a country code are Lebanese: "70 123 456", "03 123 456".
 */
export function toE164(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  let full: string;
  if (raw.trim().startsWith("+")) full = digits;
  else if (digits.startsWith("00")) full = digits.slice(2);
  else if (digits.startsWith("961") && digits.length >= 10) full = digits;
  else {
    const local = digits.replace(/^0/, "");
    // Lebanese numbers are 7 or 8 digits; anything longer already has a country code.
    if (local.length < 7) return null;
    full = local.length <= 8 ? `961${local}` : digits;
  }
  // "+961 (0)3 …": the 0 is only dialled inside Lebanon.
  full = full.replace(/^9610/, "961");
  return /^[1-9]\d{7,14}$/.test(full) ? `+${full}` : null;
}
