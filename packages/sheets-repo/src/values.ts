import { randomBytes } from 'node:crypto';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Prefixed ULID, e.g. `brg_01JF…`: sortable by time, never a row number. */
export function newId(prefix: string, now = Date.now()): string {
  let time = '';
  for (let i = 0, t = now; i < 10; i++, t = Math.floor(t / 32)) time = CROCKFORD[t % 32] + time;
  const random = Array.from(randomBytes(16), (b) => CROCKFORD[b % 32]).join('');
  return `${prefix}_${time}${random}`;
}

const DAY_MS = 86_400_000;
const JAKARTA_MS = 7 * 3_600_000; // no daylight saving
const EPOCH_SERIAL = 25_569; // 1970-01-01 in Sheets' day numbers

/** ISO time → Sheets day number in Asia/Jakarta. */
export const toSerial = (iso: string): number =>
  (Date.parse(iso) + JAKARTA_MS) / DAY_MS + EPOCH_SERIAL;

/** Sheets day number → ISO time, to the second. */
export const fromSerial = (serial: number): string => {
  const ms = Math.round(((serial - EPOCH_SERIAL) * DAY_MS - JAKARTA_MS) / 1000) * 1000;
  return new Date(ms).toISOString();
};

/** Now, without milliseconds: what the sheet can hold exactly. */
export const nowIso = (now = new Date()): string =>
  new Date(Math.floor(now.getTime() / 1000) * 1000).toISOString();
