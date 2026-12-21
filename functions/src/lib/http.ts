/** Minimal request/response shapes, so handlers can be tested without a server. */
export interface ApiRequest {
  method: string;
  path: string;
  query: Record<string, string | undefined>;
  headers: Record<string, string | undefined>;
  body?: unknown;
}
/** An answer the caller can act on; `code` is what the web app and sidebar translate. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
    this.name = 'ApiError';
  }
}
export interface ApiResponse {
  status: number;
  headers?: Record<string, string>;
  cookies?: string[];
  body?: unknown;
}

export function readCookie(req: ApiRequest, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

/** HttpOnly, SameSite=Lax cookie. Over https it is `Secure` with the `__Host-` prefix. */
export function hostCookie(origin: string, name: string) {
  const secure = origin.startsWith('https://');
  const fullName = secure ? `__Host-${name}` : name;
  const attributes = `Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  return {
    name: fullName,
    set: (value: string, maxAgeSeconds: number) =>
      `${fullName}=${value}; Max-Age=${maxAgeSeconds}; ${attributes}`,
    clear: `${fullName}=; Max-Age=0; ${attributes}`,
  };
}

/** Only paths inside our own app; anything else falls back (prevents open redirects). */
export function safeReturnTo(value: string | undefined, fallback = '/beranda'): string {
  if (!value || value.length > 200 || !/^\/[A-Za-z0-9]/.test(value)) return fallback;
  return /^[A-Za-z0-9\-._~/?=&%]*$/.test(value) ? value : fallback;
}
