import type { Server } from 'node:http';

export function createFakeGoogle(): {
  server: Server;
  grants: Map<string, string>;
  state: { revoked: string[]; failRevoke: boolean };
  allow(params: URLSearchParams, email: string, options?: { withoutDrive?: boolean }): string;
};
