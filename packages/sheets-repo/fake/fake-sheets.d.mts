export interface FakeFile {
  properties: Record<string, unknown>;
  metadata: { metadataKey: string; metadataValue: string; location: Record<string, unknown> }[];
  sheets: Map<number, { title: string; rowCount: number; columnCount: number; grid: unknown[][] }>;
}
export function createFakeSheets(): {
  files: Map<string, FakeFile>;
  calls: { read: number; write: number };
  failures: number[];
  deleteColumn(id: string, sheetId: number, at: number): void;
  deleteSheet(id: string, sheetId: number): void;
  handle(method: string, path: string, body?: unknown): [number, unknown] | undefined;
};
