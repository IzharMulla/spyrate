/**
 * Normalizes a social handle or username so lookup & uniqueness checks
 * treat "@Shop_Name", "shop_name ", and "SHOP_NAME" identically.
 */
export function normalizeHandle(rawHandle) {
  if (!rawHandle || typeof rawHandle !== 'string') return undefined;
  const cleaned = rawHandle
    .trim()
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Normalizes a phone number by keeping digits only and stripping common
 * country/trunk prefixes (such as +91 / 0091 / leading 0 on 10-digit numbers)
 * so "+91 98765 11111", "09876511111", and "9876511111" match identically.
 */
export function normalizePhone(rawPhone) {
  if (!rawPhone || typeof rawPhone !== 'string') return undefined;
  let digits = rawPhone.replace(/\D/g, '');

  if (digits.length === 14 && digits.startsWith('0091')) {
    digits = digits.slice(4);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  return digits.length >= 7 ? digits : undefined;
}
