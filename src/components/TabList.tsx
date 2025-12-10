import type { TabItem } from "../hooks/useTabs";
import type { Section, ListItem, DragItem, DragHint } from "../types";
import { GroupSection } from "./GroupSection";
import { TabRow } from "./TabRow";
import { DragGhost } from "./DragGhost";

type Props = {
  listItems: ListItem[];
  dragItem: DragItem;
  dragHint: DragHint;
  isCurrentPos: (key: string) => boolean;
  getSection: (groupId: number) => Section | undefined;
  openMenu: (tab: TabItem, e: React.MouseEvent) => void;
  openGroupMenu: (
    group: { groupId: number; title: string; color?: string; colorName?: chrome.tabGroups.ColorEnum; tabs: TabItem[]; collapsed?: boolean },
    e: React.MouseEvent,
  ) => void;
  onTabDragStart: (tab: TabItem) => void;
  onGroupDragStart: (groupId: number) => void;
  onDragOver: (key: string, e: React.DragEvent) => void;
  onRowDrop: (target: TabItem) => void;
  onGroupDrop: (groupId: number) => void;
  onDragEnd: () => void;
};

export function TabList({
  listItems,
  dragItem,
  dragHint,
  isCurrentPos,
  getSection,
  openMenu,
  openGroupMenu,
  onTabDragStart,
  onGroupDragStart,
  onDragOver,
  onRowDrop,
  onGroupDrop,
  onDragEnd,
}: Props) {
  const showGhost = dragItem && dragHint && !isCurrentPos(dragHint.beforeKey);
  const rows: React.ReactNode[] = [];
  let lastWasPinned = false;
  let addedDivider = false;

  listItems.forEach((item, idx) => {
    const key = item.kind === "group" ? `group-${item.section.groupId}` : `tab-${item.tab.id}`;
    const isPinned = item.kind === "tab" && item.tab.pinned;

    if (!addedDivider && lastWasPinned && !isPinned) {
      rows.push(<li key="pinned-divider" className="h-px min-h-px bg-panel-border my-1" />);
      addedDivider = true;
    }

    if (showGhost && dragHint?.beforeKey === key) {
      rows.push(<DragGhost key="ghost-before" dragItem={dragItem} getSection={getSection} />);
    }

    if (item.kind === "group") {
      if (!addedDivider && lastWasPinned) {
        rows.push(<li key="pinned-divider" className="h-px min-h-px bg-panel-border my-1" />);
        addedDivider = true;
      }
      rows.push(
        <GroupSection
          key={item.section.key}
          section={item.section}
          onContextMenuTab={openMenu}
          onContextMenuGroup={openGroupMenu}
          onGroupDragStart={item.section.groupId !== undefined ? onGroupDragStart : undefined}
          onGroupDragOver={
            item.section.groupId !== undefined
              ? (_, e) => onDragOver(`group-${item.section.groupId}`, e)
              : undefined
          }
          onGroupDrop={
            item.section.groupId !== undefined ? () => onGroupDrop(item.section.groupId!) : undefined
          }
          onGroupDragEnd={onDragEnd}
          renderTab={(tab, idx, tabs) => (
            <TabRow
              key={tab.id}
              tab={tab}
              roundedTop={idx === 0}
              roundedBottom={idx === tabs.length - 1}
              onContextMenu={openMenu}
              onDragStart={onTabDragStart}
              onDragOver={(t, e) => onDragOver(`tab-${t.id}`, e)}
              onDrop={onRowDrop}
              onDragEnd={onDragEnd}
            />
          )}
        />,
      );
    } else {
      rows.push(
        <TabRow
          key={item.tab.id}
          tab={item.tab}
          roundedTop
          roundedBottom
          onContextMenu={openMenu}
          onDragStart={onTabDragStart}
          onDragOver={(t, e) => onDragOver(`tab-${t.id}`, e)}
          onDrop={onRowDrop}
          onDragEnd={onDragEnd}
        />,
      );
      lastWasPinned = isPinned ?? false;
    }
  });

  if (showGhost && dragHint?.beforeKey === "end") {
    rows.push(<DragGhost key="ghost-end" dragItem={dragItem} getSection={getSection} />);
  }

  return <>{rows}</>;
}

