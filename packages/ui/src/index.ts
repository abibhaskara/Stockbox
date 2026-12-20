// @stockbox/ui — components from docs/design-system/components.md on @stockbox/tokens.
// Apps must let Tailwind scan this package: `@source "<path>/packages/ui/src";` in their CSS.
export { cn, focusRing } from './lib/cn';
export { formatIDR, formatNumber, formatQty, parseIdNumber, type ParseMode } from './lib/format';
export { useIsMobile, useMediaQuery } from './lib/use-media-query';
export {
  UiProvider,
  useUi,
  uiMessages,
  type UiLocale,
  type UiStrings,
  type UiStringKey,
} from './i18n';

export { AiMark } from './components/ai-mark';
export { Alert, type AlertProps } from './components/alert';
export { Badge, badgeVariants, type BadgeProps } from './components/badge';
export { Button, IconButton, buttonVariants, type ButtonProps } from './components/button';
export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './components/card';
export { BarChart, Sparkline, type BarDatum } from './components/charts';
export { ChatMessage } from './components/chat-message';
export { Checkbox, type CheckboxProps } from './components/checkbox';
export { Combobox, type ComboboxOption, type ComboboxProps } from './components/combobox';
export {
  DataTable,
  VIRTUALIZE_AFTER,
  type DataTableColumn,
  type DataTableProps,
} from './components/data-table';
export {
  DatePicker,
  formatDate,
  fromIsoDate,
  toIsoDate,
  type DatePickerProps,
  type IsoDate,
} from './components/date-picker';
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  type DialogContentProps,
} from './components/dialog';
export {
  DraftActionCard,
  type DraftActionCardProps,
  type DraftLine,
} from './components/draft-action-card';
export { EmptyState, type EmptyStateProps } from './components/empty-state';
export { Field, Label, useFieldControl, type FieldProps } from './components/field';
export { Input, Textarea, controlClasses, type InputProps } from './components/input';
export { LogoLockup, LogoSymbol } from './components/logo';
export { NavItem, type NavItemProps } from './components/nav-item';
export { NumberInput, type NumberInputProps } from './components/number-input';
export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from './components/popover';
export { Select, type SelectOption, type SelectProps } from './components/select';
export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
  type SheetContentProps,
} from './components/sheet';
export {
  LedgerRow,
  QuickAction,
  SectionLabel,
  SidebarFooter,
  SidebarHeader,
  SidebarWriteNote,
} from './components/sidebar/sidebar';
export { Spinner } from './components/spinner';
export { StatTile, type StatTileProps } from './components/stat-tile';
export { Stepper, type StepState } from './components/stepper';
export { Switch, type SwitchProps } from './components/switch';
export { SyncIndicator, type SyncState } from './components/sync-indicator';
export { Tabs, TabsContent, TabsList, TabsTrigger } from './components/tabs';
export {
  Toaster,
  toast,
  TOAST_DURATION_MS,
  TOAST_UNDO_DURATION_MS,
  type ToastInput,
} from './components/toast';
export { TopBar, type TopBarProps } from './components/top-bar';
export { VoiceNoteBubble, type VoiceNoteBubbleProps } from './components/voice-note-bubble';
