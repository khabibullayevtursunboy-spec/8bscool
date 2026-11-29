// XAVFSIZLIK: admin paroli kodda hardcoded qilinmaydi, faqat env'dan olinadi.
const ADMIN_PASSWORD: string =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_ADMIN_PASSWORD ?? '';

export function checkAdminPassword(input: string): boolean {
  // env bo'sh bo'lsa admin panel yopiq (xavfsiz default)
  return ADMIN_PASSWORD.length > 0 && input === ADMIN_PASSWORD;
}

export const isAdminConfigured = ADMIN_PASSWORD.length > 0;
