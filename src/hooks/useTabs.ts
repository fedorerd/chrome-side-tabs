import { useCallback, useEffect, useState } from "react";

export type TabItem = {
  id: number;
  windowId: number;
  index: number;
  title: string;
  url: string;
  favIconUrl?: string;
  active: boolean;
  groupId?: number;
  groupTitle?: string;
  groupColor?: string;
  groupColorName?: chrome.tabGroups.ColorEnum;
  groupCollapsed?: boolean;
  pinned?: boolean;
  muted?: boolean;
};

const groupColorToHex: Record<chrome.tabGroups.ColorEnum, string> = {
  grey: "#9ca3af",
  blue: "#3b82f6",
  red: "#ef4444",
  yellow: "#f59e0b",
  green: "#10b981",
  pink: "#ec4899",
  purple: "#8b5cf6",
  cyan: "#06b6d4",
  orange: "#f97316",
};

export const useTabs = () => {
  const [tabs, setTabs] = useState<TabItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [windowId, setWindowId] = useState<number | null>(null);

  const getCurrentWindowId = useCallback(async (): Promise<number | null> => {
    try {
      const current = await chrome.windows.getCurrent();
      return typeof current.id === "number" ? current.id : null;
    } catch {
      return null;
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentWindowId = await getCurrentWindowId();
      if (currentWindowId !== null) setWindowId(currentWindowId);
      const groups = await chrome.tabGroups?.query(
        currentWindowId !== null ? { windowId: currentWindowId } : {}
      ) || []

      const groupMeta = new Map<
        number,
        {
          title?: string;
          color?: chrome.tabGroups.ColorEnum;
          collapsed?: boolean;
        }
      >();
      for (const group of groups) {
        if (typeof group.id === "number") {
          groupMeta.set(group.id, {
            title: group.title,
            color: group.color,
            collapsed: group.collapsed,
          });
        }
      }

      const found = await chrome.tabs.query(
        currentWindowId !== null ? { windowId: currentWindowId } : {},
      );
      const mapped: TabItem[] = found
        .filter((tab): tab is chrome.tabs.Tab => typeof tab.id === "number")
        .map((tab) => {
          const groupId =
            tab.groupId !== undefined && tab.groupId >= 0 ? tab.groupId : undefined;
          const meta = groupId !== undefined ? groupMeta.get(groupId) : undefined;
          return {
            id: tab.id!,
            windowId: tab.windowId ?? 0,
            index: tab.index ?? 0,
            title: tab.title ?? "Untitled tab",
            url: tab.url ?? "",
            favIconUrl: tab.favIconUrl,
            active: Boolean(tab.active),
            groupId,
            groupTitle: meta?.title,
            groupColor: meta?.color ? groupColorToHex[meta.color] : undefined,
            groupColorName: meta?.color,
            groupCollapsed: meta?.collapsed,
            pinned: Boolean(tab.pinned),
            muted: Boolean(tab.mutedInfo?.muted),
          };
        });
      setTabs(mapped);
    } finally {
      setIsLoading(false);
    }
  }, [getCurrentWindowId]);

  useEffect(() => {
    void refresh();

    const handler = () => void refresh();
    const tabEvents = [
      chrome.tabs.onCreated,
      chrome.tabs.onRemoved,
      chrome.tabs.onUpdated,
      chrome.tabs.onMoved,
      chrome.tabs.onAttached,
      chrome.tabs.onDetached,
      chrome.tabs.onActivated,
    ];
    const groupEvents = chrome.tabGroups
      ? [
          chrome.tabGroups.onCreated,
          chrome.tabGroups.onUpdated,
          chrome.tabGroups.onMoved,
          chrome.tabGroups.onRemoved,
        ]
      : [];

    for (const evt of tabEvents) {
      evt.addListener(handler);
    }
    for (const evt of groupEvents) {
      evt.addListener(handler);
    }
    chrome.windows.onFocusChanged.addListener(handler);

    return () => {
      for (const evt of tabEvents) {
        evt.removeListener(handler);
      }
      for (const evt of groupEvents) {
        evt.removeListener(handler);
      }
      chrome.windows.onFocusChanged.removeListener(handler);
    };
  }, [refresh]);

  return { tabs, isLoading, refresh, windowId };
};

