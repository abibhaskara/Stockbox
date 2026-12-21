/** Same rule as the API (`functions/src/lib/http.ts`): only paths inside this app. */
export function safePath(value: string | null | undefined, fallback = '/beranda'): string {
  if (!value || value.length > 200 || !/^\/[A-Za-z0-9]/.test(value)) return fallback;
  return /^[A-Za-z0-9\-._~/?=&%]*$/.test(value) ? value : fallback;
}

export const googleSignInUrl = (returnTo: string) =>
  `/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`;

export const sheetUrl = (spreadsheetId: string) =>
  `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit`;
