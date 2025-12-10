import { useEffect, useMemo, useState } from "react";
import { TabContextMenu } from "../components/TabContextMenu";
import { GroupContextMenu } from "../components/GroupContextMenu";
import { TabList } from "../components/TabList";
import { EmptyState } from "../components/EmptyState";
import { useTabs, type TabItem } from "../hooks/useTabs";
import { useTabActions } from "../hooks/useTabActions";
import type { Section, ListItem, DragItem, DragHint } from "../types";

export default function SidePanel() {
  const { tabs, refresh } = useTabs();
  const [query, setQuery] = useState("");
  const [windows, setWindows] = useState<chrome.windows.Window[]>([]);

  // Menu state
  const [menu, setMenu] = useState<{ tab: TabItem; x: number; y: number } | null>(null);
  const [groupMenu, setGroupMenu] = useState<{
    groupId: number;
    title: string;
    color?: string;
    colorName?: chrome.tabGroups.ColorEnum;
    tabs: TabItem[];
    x: number;
    y: number;
    collapsed?: boolean;
  } | null>(null);

  // Drag state
  const [dragItem, setDragItem] = useState<DragItem>(null);
  const [dragHint, setDragHint] = useState<DragHint>(null);
  const [optimisticTabs, setOptimisticTabs] = useState<TabItem[] | null>(null);
  const [optimisticPrev, setOptimisticPrev] = useState<TabItem[] | null>(null);

  const baseTabs = optimisticTabs ?? tabs;
  const actions = useTabActions(menu?.tab ?? null, tabs, windows, () => setMenu(null));

  useEffect(() => {
    if (menu) chrome.windows.getAll({ populate: false }).then(setWindows);
  }, [menu]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseTabs;
    return baseTabs.filter((t) => t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q));
  }, [query, baseTabs]);

  const listItems = useMemo<ListItem[]>(() => {
    const ordered = [...filtered].sort((a, b) => a.index - b.index);
    const items: ListItem[] = [];
    const groups = new Map<number, Section>();

    for (const tab of ordered) {
      if (tab.groupId !== undefined && tab.groupId >= 0) {
        let section = groups.get(tab.groupId);
        if (!section) {
          section = {
            key: `group-${tab.groupId}`,
            groupId: tab.groupId,
            title: tab.groupTitle || "Tab Group",
            color: tab.groupColor,
            colorName: tab.groupColorName,
            tabs: [],
            isGroup: true,
            collapsed: tab.groupCollapsed,
            minIndex: tab.index,
          };
          groups.set(tab.groupId, section);
          items.push({ kind: "group", section });
        }
        section.tabs.push(tab);
        section.minIndex = Math.min(section.minIndex ?? tab.index, tab.index);
      } else {
        items.push({ kind: "tab", tab });
      }
    }
    return items;
  }, [filtered]);

  // Menu helpers
  const clamp = (x: number, y: number, w = 160, h = 300) => ({
    x: Math.min(x, Math.max(0, innerWidth - w - 8)),
    y: Math.min(y, Math.max(0, innerHeight - h - 8)),
  });

  const openMenu = (tab: TabItem, e: React.MouseEvent) => setMenu({ tab, ...clamp(e.clientX, e.clientY) });

  const openGroupMenu = (
    group: { groupId: number; title: string; color?: string; colorName?: chrome.tabGroups.ColorEnum; tabs: TabItem[]; collapsed?: boolean },
    e: React.MouseEvent,
  ) => setGroupMenu({ ...group, ...clamp(e.clientX, e.clientY, 192) });

  // Drag helpers
  const getKeys = () => {
    const keys: string[] = [];
    listItems.forEach((item) => {
      if (item.kind === "group") {
        keys.push(`group-${item.section.groupId}`);
        item.section.tabs.forEach((t) => keys.push(`tab-${t.id}`));
        keys.push(`group-end-${item.section.groupId}`);
      } else {
        keys.push(`tab-${item.tab.id}`);
      }
    });
    return keys;
  };

  const isCurrentPos = (beforeKey: string) => {
    if (!dragItem) return false;
    const keys = getKeys();
    if (dragItem.type === "tab") {
      const idx = keys.indexOf(`tab-${dragItem.tab.id}`);
      return beforeKey === `tab-${dragItem.tab.id}` || beforeKey === (keys[idx + 1] ?? "end");
    }
    const start = keys.indexOf(`group-${dragItem.groupId}`);
    const end = keys.indexOf(`group-end-${dragItem.groupId}`);
    const bIdx = keys.indexOf(beforeKey);
    return bIdx >= start && bIdx <= end;
  };

  const parseKey = (key: string) => {
    if (key === "end") return { kind: "end" as const };
    if (key.startsWith("tab-")) return { kind: "tab" as const, id: +key.slice(4) };
    if (key.startsWith("group-end-")) return { kind: "group-end" as const, id: +key.slice(10) };
    if (key.startsWith("group-")) return { kind: "group" as const, id: +key.slice(6) };
    return null;
  };

  const reindex = (arr: TabItem[]) => arr.map((t, i) => ({ ...t, index: i }));

  const applyOptimistic = (beforeKey: string) => {
    if (!dragItem) return false;
    const target = parseKey(beforeKey);
    if (!target) return false;
    const ordered = [...baseTabs].sort((a, b) => a.index - b.index);

    if (dragItem.type === "tab") {
      const srcIdx = ordered.findIndex((t) => t.id === dragItem.tab.id);
      if (srcIdx === -1) return false;
      const src = ordered.splice(srcIdx, 1)[0];
      let insertAt = ordered.length;
      if (target.kind === "tab") insertAt = ordered.findIndex((t) => t.id === target.id);
      else if (target.kind === "group") insertAt = ordered.findIndex((t) => t.groupId === target.id);
      else if (target.kind === "group-end") {
        const last = [...ordered].reverse().findIndex((t) => t.groupId === target.id);
        insertAt = last >= 0 ? ordered.length - last : ordered.length;
      }
      if (insertAt < 0) insertAt = ordered.length;
      const moved = {
        ...src,
        groupId:
          target.kind === "group" || target.kind === "group-end"
            ? target.id
            : target.kind === "tab"
              ? ordered[insertAt]?.groupId
              : undefined,
      };
      ordered.splice(insertAt, 0, moved);
      setOptimisticPrev(baseTabs);
      setOptimisticTabs(reindex(ordered));
      return true;
    }

    const chunk = ordered.filter((t) => t.groupId === dragItem.groupId);
    if (!chunk.length) return false;
    const rest = ordered.filter((t) => t.groupId !== dragItem.groupId);
    let insertAt = rest.length;
    if (target.kind === "tab") insertAt = rest.findIndex((t) => t.id === target.id);
    else if (target.kind === "group") insertAt = rest.findIndex((t) => t.groupId === target.id);
    else if (target.kind === "group-end") {
      const last = [...rest].reverse().findIndex((t) => t.groupId === target.id);
      insertAt = last >= 0 ? rest.length - last : rest.length;
    }
    if (insertAt < 0) insertAt = rest.length;
    setOptimisticPrev(baseTabs);
    setOptimisticTabs(reindex([...rest.slice(0, insertAt), ...chunk, ...rest.slice(insertAt)]));
    return true;
  };

  const clearOptimistic = () => {
    setOptimisticTabs(null);
    setOptimisticPrev(null);
  };

  const adjusted = (src: number, tgt: number) => (src < tgt ? tgt - 1 : tgt);

  const getSection = (groupId: number) =>
    listItems.find((i): i is { kind: "group"; section: Section } => i.kind === "group" && i.section.groupId === groupId)
      ?.section;

  // Drag handlers
  const onTabDragStart = (tab: TabItem) => {
    setDragItem({ type: "tab", tab });
    setDragHint(null);
  };

  const onGroupDragStart = (groupId: number) => {
    setDragItem({ type: "group", groupId });
    setDragHint(null);
  };

  const onDragOver = (key: string, e: React.DragEvent) => {
    if (!dragItem) return;
    e.preventDefault();
    if (isCurrentPos(key)) {
      setDragHint(null);
      return;
    }
    setDragHint({ kind: dragItem.type, beforeKey: key });
  };

  const onRowDrop = async (target: TabItem) => {
    if (!dragItem) return;
    const ok = applyOptimistic(`tab-${target.id}`);
    try {
      if (dragItem.type === "tab") {
        const src = dragItem.tab;
        if (src.id !== target.id) {
          await chrome.tabs.move(src.id, { index: adjusted(src.index, target.index) });
          if (target.groupId !== undefined && target.groupId >= 0 && target.groupId !== src.groupId) {
            await chrome.tabs.group({ tabIds: src.id, groupId: target.groupId });
          }
        }
      } else {
        await chrome.tabGroups.move(dragItem.groupId, { index: target.index });
      }
      clearOptimistic();
    } catch {
      if (ok && optimisticPrev) setOptimisticTabs(optimisticPrev);
    } finally {
      setDragItem(null);
      setDragHint(null);
      refresh();
    }
  };

  const onGroupDrop = async (targetGroupId: number) => {
    if (!dragItem) return;
    if (dragItem.type === "tab") {
      const src = dragItem.tab;
      const groupTabs = tabs.filter((t) => t.groupId === targetGroupId).sort((a, b) => a.index - b.index);
      const idx = groupTabs.length ? groupTabs[groupTabs.length - 1].index + 1 : tabs.length;
      await chrome.tabs.move(src.id, { index: idx });
      await chrome.tabs.group({ tabIds: src.id, groupId: targetGroupId });
    } else {
      const section = getSection(targetGroupId);
      if (section) {
        const size = getSection(dragItem.groupId)?.tabs.length ?? 0;
        const tgt = section.minIndex ?? 0;
        const adj = (getSection(dragItem.groupId)?.minIndex ?? 0) < tgt ? tgt - size : tgt;
        await chrome.tabGroups.move(dragItem.groupId, { index: adj });
      }
    }
    setDragItem(null);
    setDragHint(null);
    refresh();
  };

  const onDragEnd = async () => {
    if (!dragItem || !dragHint) return;
    const ok = applyOptimistic(dragHint.beforeKey);
    const target = parseKey(dragHint.beforeKey);
    try {
      if (!target) return;
      if (dragItem.type === "tab") {
        const src = dragItem.tab;
        const tgtIdx =
          target.kind === "end"
            ? baseTabs.length
            : target.kind === "tab"
              ? baseTabs.find((t) => t.id === target.id)?.index ?? baseTabs.length
              : (() => {
                  const s = getSection(target.id);
                  if (!s) return null;
                  return target.kind === "group-end" ? (s.tabs[s.tabs.length - 1]?.index ?? 0) + 1 : s.minIndex ?? 0;
                })();
        if (tgtIdx !== null && src.index !== tgtIdx) {
          await chrome.tabs.move(src.id, { index: adjusted(src.index, tgtIdx) });
          if ((target.kind === "group" || target.kind === "group-end") && target.id !== src.groupId) {
            await chrome.tabs.group({ tabIds: src.id, groupId: target.id });
          } else if (target.kind === "tab") {
            const tt = baseTabs.find((t) => t.id === target.id);
            if (tt?.groupId !== undefined && tt.groupId >= 0 && tt.groupId !== src.groupId) {
              await chrome.tabs.group({ tabIds: src.id, groupId: tt.groupId });
            }
          }
        }
      } else {
        const tgtIdx =
          target.kind === "end"
            ? baseTabs.length
            : target.kind === "tab"
              ? baseTabs.find((t) => t.id === target.id)?.index ?? baseTabs.length
              : (() => {
                  const s = getSection(target.id);
                  if (!s) return null;
                  return target.kind === "group-end" ? (s.tabs[s.tabs.length - 1]?.index ?? 0) + 1 : s.minIndex ?? 0;
                })();
        if (tgtIdx !== null) {
          const section = getSection(dragItem.groupId);
          const size = section?.tabs.length ?? 0;
          const srcStart = section?.minIndex ?? 0;
          const adj = srcStart < tgtIdx ? Math.max(0, tgtIdx - size) : tgtIdx;
          await chrome.tabGroups.move(dragItem.groupId, { index: adj });
        }
      }
      clearOptimistic();
    } catch {
      if (ok && optimisticPrev) setOptimisticTabs(optimisticPrev);
    } finally {
      setDragItem(null);
      setDragHint(null);
      refresh();
    }
  };

  const handleSearch = () => {
    chrome.tabs.create({
      url: query.startsWith("http") ? query : `https://google.com/search?q=${encodeURIComponent(query)}`,
      active: true,
    });
    refresh();
  };

  const handleNewTab = () => {
    chrome.tabs.create({}).then((t) => {
      if (t.windowId) chrome.windows.update(t.windowId, { focused: true });
      if (t.id) chrome.tabs.update(t.id, { active: true });
      refresh();
    });
  };

  return (
    <main className="flex flex-col gap-2 h-screen p-2 border bg-panel border-panel-border text-[11px]">
      <input
        className="w-full rounded px-2 py-1.5 text-[11px] border focus:outline-none focus:ring-1 focus:ring-accent/50 bg-card border-panel-border"
        type="search"
        placeholder="Filter tabs..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <ul className="flex flex-col p-0 list-none overflow-x-visible overflow-y-auto">
        {listItems.length === 0 ? (
          <EmptyState query={query} onSearch={handleSearch} />
        ) : (
          <TabList
            listItems={listItems}
            dragItem={dragItem}
            dragHint={dragHint}
            isCurrentPos={isCurrentPos}
            getSection={getSection}
            openMenu={openMenu}
            openGroupMenu={openGroupMenu}
            onTabDragStart={onTabDragStart}
            onGroupDragStart={onGroupDragStart}
            onDragOver={onDragOver}
            onRowDrop={onRowDrop}
            onGroupDrop={onGroupDrop}
            onDragEnd={onDragEnd}
          />
        )}
      </ul>

      <button
        className="w-full rounded border border-panel-border bg-card px-2 py-1 text-[10px] text-muted hover:bg-row-hover hover:text-text-base transition-colors"
        onClick={handleNewTab}
      >
        + New tab
      </button>

      {menu && <TabContextMenu menu={menu} actions={actions} onClose={() => setMenu(null)} />}
      {groupMenu && (
        <GroupContextMenu
          menu={groupMenu}
          onClose={() => setGroupMenu(null)}
          onUpdate={(u) => setGroupMenu((m) => (m ? { ...m, ...u } : m))}
          refresh={refresh}
        />
      )}
    </main>
  );
}
