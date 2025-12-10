import { TabItem } from "../hooks/useTabs";
import { TabRow } from "./TabRow";

type Props = {
  section: {
    key: string;
    groupId?: number;
    title: string;
    color?: string;
    tabs: TabItem[];
    isGroup: boolean;
    collapsed?: boolean;
  };
  onContextMenuTab?: (tab: TabItem, event: React.MouseEvent) => void;
  onContextMenuGroup?: (
    group: {
      groupId: number;
      title: string;
      color?: string;
      tabs: TabItem[];
      collapsed?: boolean;
    },
    event: React.MouseEvent,
  ) => void;
  onGroupDragStart?: (groupId: number, event: React.DragEvent) => void;
  onGroupDragOver?: (groupId: number, event: React.DragEvent) => void;
  onGroupDrop?: (groupId: number, event: React.DragEvent) => void;
  onGroupDragEnd?: () => void;
  renderTab?: (tab: TabItem, index: number, tabs: TabItem[]) => React.ReactNode;
};

export function GroupSection({
  section,
  onContextMenuTab,
  onContextMenuGroup,
  onGroupDragStart,
  onGroupDragOver,
  onGroupDrop,
  onGroupDragEnd,
  renderTab,
}: Props) {
  const restoreGroup = async () => {
    if (!section.isGroup || !section.tabs[0]?.groupId) return;
    await chrome.tabGroups.update(section.tabs[0].groupId, { collapsed: false });
  };

  const toggleCollapsed = async () => {
    if (!section.isGroup || !section.groupId) return;
    await chrome.tabGroups.update(section.groupId, {
      collapsed: !section.collapsed,
    });
  };

  const onContextMenu = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (section.isGroup && section.groupId !== undefined && onContextMenuGroup) {
      onContextMenuGroup(
        {
          groupId: section.groupId,
          title: section.title,
          color: groupColor,
          tabs: section.tabs,
          collapsed: section.collapsed,
        },
        e,
      );
      return;
    }
    await restoreGroup();
  };

  const groupColor = section.isGroup
    ? section.color || "var(--accent)"
    : undefined;

  const content = (
    <ul className="flex flex-col p-0 list-none">
      {section.tabs.map((tab, idx) =>
        renderTab ? (
          renderTab(tab, idx, section.tabs)
        ) : (
          <TabRow
            key={tab.id}
            tab={tab}
            roundedTop={idx === 0}
            roundedBottom={idx === section.tabs.length - 1}
            onContextMenu={onContextMenuTab}
          />
        ),
      )}
    </ul>
  );

  if (!section.isGroup) {
    return content;
  }

  return (
    <li className="flex flex-col my-0.5">
      <button
        type="button"
        onClick={toggleCollapsed}
        onContextMenu={onContextMenu}
        draggable
        onDragStart={(e) => {
          if (section.groupId !== undefined) {
            e.dataTransfer?.setData("application/x-group-id", String(section.groupId));
            e.dataTransfer.effectAllowed = "move";
            onGroupDragStart?.(section.groupId, e);
          }
        }}
        onDragOver={(e) => {
          if (section.groupId !== undefined) {
            e.preventDefault();
            onGroupDragOver?.(section.groupId, e);
          }
        }}
        onDrop={(e) => {
          if (section.groupId !== undefined) {
            e.preventDefault();
            onGroupDrop?.(section.groupId, e);
          }
        }}
        onDragEnd={() => onGroupDragEnd?.()}
        className="flex items-center gap-2 px-2 py-1 text-[11px] font-medium rounded transition-colors hover:bg-row-hover"
        style={{ color: groupColor }}
      >
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ backgroundColor: groupColor }}
        />
        <span className="truncate flex-1 text-left">{section.title || "Untitled"}</span>
        <span
          className="text-[10px] opacity-60 tabular-nums"
          style={{ color: groupColor }}
        >
          {section.tabs.length}
        </span>
        <span
          className={`text-[10px] opacity-40 transition-transform ${section.collapsed ? "" : "rotate-90"}`}
        >
          ▶
        </span>
      </button>
      {!section.collapsed && (
        <div
          className="ml-3 pl-2 border-l"
          style={{ borderColor: `color-mix(in srgb, ${groupColor} 40%, transparent)` }}
        >
          {content}
        </div>
      )}
    </li>
  );
}
