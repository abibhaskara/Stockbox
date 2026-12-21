/** The full sheet contract (formulas, widths, colours, templates), for code that builds or reads files. */
import json from '../../../docs/architecture/sheet-contract.schema.json';
import type { ListKey, TabKey } from './generated/contract';

export type ColumnType =
  | 'id'
  | 'text'
  | 'enum'
  | 'ref'
  | 'money'
  | 'qty'
  | 'int'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'url'
  | 'phone'
  | 'json'
  | 'formula';

export interface SheetColumn {
  key: string;
  label: { id: string; en: string };
  type: ColumnType;
  enum?: ListKey;
  ref?: TabKey;
  width?: number;
  hidden?: boolean;
  protected?: boolean;
  fnb_only?: boolean;
  formula?: { array: string };
}
export interface SheetTab {
  key: TabKey;
  name: { id: string; en: string };
  mode: 'formula' | 'mutable' | 'append_only' | 'config';
  order: number;
  color?: string;
  hidden?: boolean;
  protected?: boolean;
  columns: SheetColumn[];
}
export interface SheetContract {
  schemaVersion: number;
  tabs: SheetTab[];
  lists: Record<ListKey, string[]>;
  config: { key: string; value: string; note: string }[];
  templates: Record<
    TemplateKey,
    { label: string; categories: string[]; labels: string[]; skip_tabs: string[] }
  >;
}
export const TEMPLATE_KEYS = ['retail', 'fnb', 'blank'] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export const sheetContract = json as unknown as SheetContract;
