export function maskPhoneMiddle(phone: string): string {
  const clean = phone.trim();
  if (/^1[3-9]\d{9}$/.test(clean) || /^\d{11}$/.test(clean)) {
    return clean.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  }
  if (clean.length >= 7) {
    return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
  }
  return clean;
}
