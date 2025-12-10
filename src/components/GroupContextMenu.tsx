import type { TabItem } from "../hooks/useTabs";
import { GROUP_COLORS } from "../types";

type GroupMenuState = {
  groupId: number;
  title: string;
  color?: string;
  colorName?: chrome.tabGroups.ColorEnum;
  tabs: TabItem[];
  x: number;
  y: number;
  collapsed?: boolean;
};

type Props = {
  menu: GroupMenuState;
  onClose: () => void;
  onUpdate: (update: Partial<GroupMenuState>) => void;
  refresh: () => void;
};

export function GroupContextMenu({ menu, onClose, onUpdate, refresh }: Props) {
  const handleNameChange = async (value: string) => {
    onUpdate({ title: value });
    await chrome.tabGroups.update(menu.groupId, { title: value });
    refresh();
  };

  const handleColorChange = async (color: (typeof GROUP_COLORS)[number]) => {
    onUpdate({ colorName: color.value, color: color.hex });
    await chrome.tabGroups.update(menu.groupId, { color: color.value });
    refresh();
  };

  const handleNewTab = async () => {
    const first = menu.tabs[0];
    const tab = await chrome.tabs.create({
      windowId: first.windowId,
      index: first.index + menu.tabs.length,
    });
    if (tab.id !== undefined) {
      await chrome.tabs.group({ tabIds: tab.id, groupId: menu.groupId });
    }
    onClose();
    refresh();
  };

  const handleMoveToNewWindow = async () => {
    const ids = menu.tabs
      .map((t) => t.id)
      .filter((id): id is number => typeof id === "number");
    if (!ids.length) return;
    const newWin = await chrome.windows.create({ tabId: ids[0] });
    if (newWin?.id && ids.length > 1) {
      await chrome.tabs.move(ids.slice(1), { windowId: newWin.id, index: -1 });
    }
    if (newWin?.id) await chrome.windows.update(newWin.id, { focused: true });
    onClose();
    refresh();
  };

  const handleUngroup = async () => {
    const ids = menu.tabs
      .map((t) => t.id)
      .filter((id): id is number => typeof id === "number");
    if (ids.length) await chrome.tabs.ungroup(ids);
    onClose();
    refresh();
  };

  const handleClose = async () => {
    const ids = menu.tabs
      .map((t) => t.id)
      .filter((id): id is number => typeof id === "number");
    if (ids.length) await chrome.tabs.remove(ids);
    onClose();
    refresh();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div
        className="absolute z-50 w-48 rounded border border-panel-border bg-panel shadow-lg p-2 space-y-2"
        style={{ top: menu.y, left: menu.x }}
      >
        <input
          className="w-full rounded border border-panel-border bg-card px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-accent/50"
          placeholder="Group name"
          value={menu.title}
          onChange={(e) => void handleNameChange(e.target.value)}
        />

        <div className="flex flex-wrap gap-1.5">
          {GROUP_COLORS.map((c) => (
            <button
              key={c.value}
              className={`h-5 w-5 rounded-full transition-transform hover:scale-110 ${
                menu.colorName === c.value
                  ? "ring-2 ring-offset-1 ring-offset-panel"
                  : ""
              }`}
              style={{ background: c.hex }}
              onClick={() => void handleColorChange(c)}
            />
          ))}
        </div>

        <div className="min-h-px h-px bg-panel-border" />

        <div className="flex flex-col">
          <button
            className="w-full text-left px-1.5 py-1 text-[11px] hover:bg-row-hover rounded-sm"
            onClick={() => void handleNewTab()}
          >
            New tab in group
          </button>
          <button
            className="w-full text-left px-1.5 py-1 text-[11px] hover:bg-row-hover rounded-sm"
            onClick={() => void handleMoveToNewWindow()}
          >
            Move to new window
          </button>
          <button
            className="w-full text-left px-1.5 py-1 text-[11px] hover:bg-row-hover rounded-sm"
            onClick={() => void handleUngroup()}
          >
            Ungroup
          </button>
          <button
            className="w-full text-left px-1.5 py-1 text-[11px] hover:bg-row-hover rounded-sm text-red-400"
            onClick={() => void handleClose()}
          >
            Close group
          </button>
        </div>
      </div>
    </>
  );
}

