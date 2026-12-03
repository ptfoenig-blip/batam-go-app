// CABUCI V13.1 | STEP 05C.1 | app/api/cabuci-chat/_privacy.ts
// Server-side text screening. Not an identity verifier or a guarantee of anonymity.
// Call on EVERY message write (before persistence). Do not log rejected text.
// This module alone exposes no endpoint and changes no existing API.
export const PRIVACY_REVISION = 'V13.1_CHAT_PRIVACY_01';
export type PrivacyReason = 'invalid_text' | 'contact' | 'external_link' | 'sensitive_data';
export type PrivacyResult = { ok: true; body: string } | { ok: false; reason: PrivacyReason; message: string };
const reject = (reason: PrivacyReason): PrivacyResult => ({
  ok: false, reason,
  message: reason === 'invalid_text' ? 'Masukkan pesan teks yang valid (maksimal 2.000 karakter).'
    : 'Demi keamanan, jangan bagikan data pribadi, informasi pembayaran, atau tautan eksternal. Silakan ubah pesan Anda.'
});

// Convert common non-ASCII decimal digits after compatibility normalization.
// Other decimal scripts are rejected rather than silently bypassing checks.
function normalize(s: string): string {
  return s.normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0)-0x660))
    .replace(/[\u06f0-\u06f9]/g, c => String(c.charCodeAt(0)-0x6f0))
    .replace(/[\u0966-\u096f]/g, c => String(c.charCodeAt(0)-0x966))
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/gu, ' ').trim().toLowerCase();
}

export function screenChatText(input: unknown): PrivacyResult {
  if (typeof input !== 'string' || input.length > 4000) return reject('invalid_text');
  const body = input.normalize('NFKC').replace(/\p{Cf}/gu, '').trim();
  if (!body || Array.from(body).length > 2000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(body)) return reject('invalid_text');
  const s = normalize(body);
  if (/\p{Nd}/u.test(s.replace(/[0-9]/g, ''))) return reject('invalid_text');
  const compact = s.replace(/[\s()[\]{}_.-]+/gu, '');
  // URLs, domains, contact channels and common obfuscated email punctuation.
  const contactForm = s.replace(/\s*(?:\(\s*at\s*\)|\[\s*at\s*\]|\bat\b)\s*/gu, '@')
    .replace(/\s*(?:\(\s*(?:dot|titik)\s*\)|\[\s*(?:dot|titik)\s*\]|\b(?:dot|titik)\b)\s*/gu, '.');
  if (/@/u.test(contactForm) || /\b(?:email|e-mail|gmail|yahoo|hotmail|outlook)\b/u.test(s) && /\b(?:hubungi|kirim|alamat|saya|aku|ke)\b/u.test(s)) return reject('contact');
  if (/(?:https?\s*:\s*\/|www\s*\.|(?:^|\W)(?:[a-z0-9](?:[a-z0-9-]{0,62})\s*\.\s*)+(?:com|net|org|id|io|app|me|co|info|biz|xyz|ly|dev|link|site|online|shop|store|ai|uk|sg|my|tv)(?![a-z0-9-]))/iu.test(contactForm)
      || /(?:https?:\/\/|www\.|wa\.me|t\.me|bit\.ly)/iu.test(s)) return reject('external_link');
  if (/\b(?:whats\s*app|telegram|wechat|line\s*id|instagram|tiktok|facebook|signal)\b/u.test(s) || /\b(?:wa|ig)\s*(?:saya|aku|ke|nya|di|:|\d)/u.test(s) || /\b(?:hubungi|kontak|chat)\s+(?:wa|ig)\b/u.test(s)) return reject('contact');
  // Clearly labeled rupiah amounts are ordinary marketplace communication.
  // Mask ONLY well-formed amounts; do not mask phone-shaped plain digit strings.
  const numeric = s.replace(/\brp\.?\s*\d{1,3}(?:[.,]\d{3})+(?:,\d{2})?(?![\d.,-])/gu, ' harga ');
  // Contiguous or separated long numbers: phone, NIK, accounts, cards.
  // Also catch international prefixes and Indonesian mobile numbers.
  if (/(?:^|[^0-9])(?:\+?62|0)\s*[-.()\s]*8(?:[-.()\s]*\d){7,13}(?!\d)/u.test(numeric)) return reject('contact');
  if (/(?:\d[\s()._/-]*){8,}/u.test(numeric)) return reject('sensitive_data');
  // Explicit sensitive requests or disclosures, including short OTP/PIN values.
  if (/\b(?:otp|kode\s+verifikasi|pin|password|kata\s+sandi|nik|no\.?\s*ktp|nomor\s+ktp|paspor|passport|rekening|rek\.?|qris|cvv|cvc|nomor\s+kartu|alamat\s+rumah)\b/u.test(s)) return reject('sensitive_data');
  if (/\b(?:nomor|no\.?)\s*(?:hp|handphone|ponsel|telepon|telp|wa)\b/u.test(s) || /\b(?:alamat|rumah)\s+(?:saya|aku|kamu)\b/u.test(s)) return reject('contact');
  // Catch common spelling of contact digits. Ordinary short quantities remain allowed.
  const words = /\b(?:nol|kosong|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|zero|one|two|three|four|five|six|seven|eight|nine)\b/gu;
  const wordDigits = s.replace(words, '#');
  if (/(?:#[\s,./_-]*){5,}/u.test(wordDigits) || /(?:0|62)8\d{7,13}/u.test(compact.replace(/[^0-9+]/g,''))) {
    // Do not apply the compact digit rule to unrelated numbers spread across words.
    if (/(?:#[\s,./_-]*){5,}/u.test(wordDigits) || /(?:0|62)8\d{7,13}/u.test(numeric.replace(/[\s()[\]{}_.-]+/gu,''))) return reject('contact');
  }
  return {ok:true, body};
}
