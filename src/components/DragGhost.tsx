import type { TabItem } from "../hooks/useTabs";
import type { Section, DragItem } from "../types";
import { TabRow } from "./TabRow";

type Props = {
  dragItem: DragItem;
  getSection: (groupId: number) => Section | undefined;
};

export function DragGhost({ dragItem, getSection }: Props) {
  if (!dragItem) return null;

  if (dragItem.type === "tab") {
    return (
      <TabRow
        key="ghost"
        tab={dragItem.tab}
        roundedTop
        roundedBottom
        classNameOverride="opacity-50 pointer-events-none border border-dashed border-panel-border"
      />
    );
  }

  const section = getSection(dragItem.groupId);
  return (
    <li key="ghost" className="my-0.5 opacity-50 pointer-events-none">
      <div className="flex items-center gap-2 px-2 py-1 rounded bg-card border border-dashed border-panel-border">
        <span className="w-2 h-2 rounded-full" style={{ background: section?.color }} />
        <span className="text-[11px]" style={{ color: section?.color }}>
          {section?.title ?? "Group"}
        </span>
        <span className="text-[10px] text-muted">{section?.tabs.length ?? 0}</span>
      </div>
    </li>
  );
}

