import type { createFakeSheets } from '@stockbox/sheets-repo/fake';
import type { Server } from 'node:http';

export function createFakeGoogle(): {
  server: Server;
  grants: Map<string, string>;
  sheets: ReturnType<typeof createFakeSheets>;
  state: { revoked: string[]; failRevoke: boolean };
  allow(params: URLSearchParams, email: string, options?: { withoutDrive?: boolean }): string;
};
