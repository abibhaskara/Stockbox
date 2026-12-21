export interface FakeFile {
  properties: Record<string, unknown>;
  metadata: { metadataKey: string; metadataValue: string; location: Record<string, unknown> }[];
  sheets: Map<number, { title: string; rowCount: number; grid: unknown[][] }>;
}
export function createFakeSheets(): {
  files: Map<string, FakeFile>;
  calls: { read: number; write: number };
  failures: number[];
  handle(method: string, path: string, body?: unknown): [number, unknown] | undefined;
};
