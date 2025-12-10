import type { TabItem } from "./hooks/useTabs";

export type Section = {
  key: string;
  groupId?: number;
  title: string;
  color?: string;
  colorName?: chrome.tabGroups.ColorEnum;
  tabs: TabItem[];
  isGroup: boolean;
  collapsed?: boolean;
  minIndex?: number;
};

export type ListItem =
  | { kind: "group"; section: Section }
  | { kind: "tab"; tab: TabItem };

export type DragItem =
  | { type: "tab"; tab: TabItem }
  | { type: "group"; groupId: number }
  | null;

export type DragHint = { kind: "tab" | "group"; beforeKey: string } | null;

export type GroupColor = {
  label: string;
  value: chrome.tabGroups.ColorEnum;
  hex: string;
};

export const GROUP_COLORS: GroupColor[] = [
  { label: "Grey", value: "grey", hex: "#9ca3af" },
  { label: "Blue", value: "blue", hex: "#3b82f6" },
  { label: "Red", value: "red", hex: "#ef4444" },
  { label: "Yellow", value: "yellow", hex: "#f59e0b" },
  { label: "Green", value: "green", hex: "#10b981" },
  { label: "Pink", value: "pink", hex: "#ec4899" },
  { label: "Purple", value: "purple", hex: "#8b5cf6" },
  { label: "Cyan", value: "cyan", hex: "#06b6d4" },
  { label: "Orange", value: "orange", hex: "#f97316" },
];

