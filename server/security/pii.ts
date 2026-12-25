export interface PiiRedactionResult {
  redactedText: string;
  hadPii: boolean;
  detectedTypes: string[];
}

/**
 * Detects and masks Indonesian PII (NIK, phone numbers, emails, explicit self-reported names/addresses)
 * without altering blood pressure numbers (e.g., 140/90, 180/120) or medication dosages.
 */
export function redactPII(input: string): PiiRedactionResult {
  let text = input;
  const detectedTypes = new Set<string>();

  // 1. Indonesian NIK (16 consecutive digits, optionally spaced/hyphenated)
  const nikRegex = /\b\d{6}[-\s]?\d{6}[-\s]?\d{4}\b/g;
  if (nikRegex.test(text)) {
    detectedTypes.add('NIK');
    text = text.replace(nikRegex, '[NIK DISAMARKAN]');
  }

  // 2. Indonesian phone numbers (+62, 62, 08xx with optional spaces/dashes, 9-14 digits)
  const phoneRegex = /(?:\+62|62|0)8[1-9][0-9\s-]{7,13}\b/g;
  if (phoneRegex.test(text)) {
    detectedTypes.add('Telepon');
    text = text.replace(phoneRegex, '[NOMOR TELEPON DISAMARKAN]');
  }

  // 3. Email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  if (emailRegex.test(text)) {
    detectedTypes.add('Email');
    text = text.replace(emailRegex, '[EMAIL DISAMARKAN]');
  }

  // 4. Explicit self-reported name or street address phrases
  const selfNameRegex = /\b(nama saya(?:\s+adalah)?|saya bernama)\s+([A-Za-zÀ-ÿ'.-]+(?:\s+[A-Za-zÀ-ÿ'.-]+){0,3})/gi;
  if (selfNameRegex.test(text)) {
    detectedTypes.add('Nama');
    text = text.replace(selfNameRegex, '$1 [NAMA DISAMARKAN]');
  }

  const addressRegex = /\b(alamat saya(?:\s+di)?|rumah saya di)\s+([^.,;\n]{4,60})/gi;
  if (addressRegex.test(text)) {
    detectedTypes.add('Alamat');
    text = text.replace(addressRegex, '$1 [ALAMAT DISAMARKAN]');
  }

  return {
    redactedText: text,
    hadPii: detectedTypes.size > 0,
    detectedTypes: Array.from(detectedTypes),
  };
}
