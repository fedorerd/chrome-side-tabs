import { useMemo } from "react";
import type { TabItem } from "./useTabs";

type Action =
  | string
  | { label: string; run: () => void }
  | {
      label: string;
      type: "submenu-group" | "submenu-window";
      submenu: Array<{ label: string; run: () => void }>;
    };

export function useTabActions(
  tab: TabItem | null,
  tabs: TabItem[],
  windows: chrome.windows.Window[],
  onClose: () => void,
): Action[] {
  return useMemo(() => {
    if (!tab) return [];

    const run = async (fn: () => Promise<void> | void) => {
      try {
        await fn();
      } finally {
        onClose();
      }
    };

    const sameWindowTabs = tabs.filter((t) => t.windowId === tab.windowId);
    const otherTabs = sameWindowTabs.filter((t) => t.id !== tab.id);
    const belowIds = sameWindowTabs
      .filter((t) => t.index > tab.index)
      .map((t) => t.id)
      .filter((id): id is number => typeof id === "number");
    const aboveIds = sameWindowTabs
      .filter((t) => t.index < tab.index)
      .map((t) => t.id)
      .filter((id): id is number => typeof id === "number");

    const groups = tabs
      .filter((t) => t.groupId !== undefined && t.groupId >= 0)
      .reduce<Record<number, { title: string }>>((acc, t) => {
        if (t.groupId !== undefined && !acc[t.groupId]) {
          acc[t.groupId] = { title: t.groupTitle || "Tab Group" };
        }
        return acc;
      }, {});

    const otherWindows = windows.filter((w) => w.id !== tab.windowId);

    return [
      { label: "Reload", run: () => run(() => chrome.tabs.reload(tab.id)) },
      {
        label: "Duplicate",
        run: () =>
          run(async () => {
            await chrome.tabs.create({
              url: tab.url,
              windowId: tab.windowId,
              index: tab.index + 1,
            });
          }),
      },
      {
        label: tab.muted ? "Unmute" : "Mute",
        run: () => run(() => void chrome.tabs.update(tab.id, { muted: !tab.muted })),
      },
      {
        label: tab.pinned ? "Unpin" : "Pin",
        run: () => run(() => void chrome.tabs.update(tab.id, { pinned: !tab.pinned })),
      },
      "sep-1",
      { label: "Close", run: () => run(() => chrome.tabs.remove(tab.id)) },
      {
        label: "Close Others",
        run: () =>
          run(() =>
            chrome.tabs.remove(
              otherTabs.map((t) => t.id).filter((id): id is number => typeof id === "number"),
            ),
          ),
      },
      {
        label: "Close below",
        run: () => run(() => {
          if (belowIds.length) chrome.tabs.remove(belowIds);
        }),
      },
      {
        label: "Close above",
        run: () => run(() => {
          if (aboveIds.length) chrome.tabs.remove(aboveIds);
        }),
      },
      "sep-2",
      {
        label: "Add to group",
        type: "submenu-group" as const,
        submenu: [
          {
            label: "New group",
            run: () =>
              run(async () => {
                const id = await chrome.tabs.group({ tabIds: tab.id });
                await chrome.tabGroups.update(id, { collapsed: false });
              }),
          },
          ...Object.entries(groups).map(([id, meta]) => ({
            label: meta.title,
            run: () =>
              run(async () => {
                await chrome.tabs.group({ tabIds: tab.id, groupId: Number(id) });
                await chrome.tabGroups.update(Number(id), { collapsed: false });
              }),
          })),
        ],
      },
      ...(tab.groupId !== undefined && tab.groupId >= 0
        ? [{ label: "Remove from group", run: () => run(() => chrome.tabs.ungroup(tab.id)) }]
        : []),
      "sep-3",
      {
        label: "Move to window",
        type: "submenu-window" as const,
        submenu: [
          {
            label: "New window",
            run: () =>
              run(async () => {
                const win = await chrome.windows.create({ tabId: tab.id });
                if (win?.id) await chrome.windows.update(win.id, { focused: true });
              }),
          },
          ...otherWindows.map((win, idx) => ({
            label: `Window ${win.id ?? idx + 1}`,
            run: () =>
              run(async () => {
                if (win.id === undefined) return;
                await chrome.tabs.move(tab.id, { windowId: win.id, index: -1 });
                await chrome.windows.update(win.id, { focused: true });
                await chrome.tabs.update(tab.id, { active: true });
              }),
          })),
        ],
      },
    ];
  }, [tab, tabs, windows, onClose]);
}

