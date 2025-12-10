import { TabItem } from "../hooks/useTabs";

const placeholderIconLight =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect width='16' height='16' rx='2' fill='%23e5e5e5'/></svg>`,
  );

const placeholderIconDark =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect width='16' height='16' rx='2' fill='%23262626'/></svg>`,
  );

export const TabRow = ({
  tab,
  onContextMenu,
  roundedTop,
  roundedBottom,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  classNameOverride,
}: {
  tab: TabItem;
  onContextMenu?: (tab: TabItem, event: React.MouseEvent) => void;
  roundedTop?: boolean;
  roundedBottom?: boolean;
  onDragStart?: (tab: TabItem, event: React.DragEvent) => void;
  onDragOver?: (tab: TabItem, event: React.DragEvent) => void;
  onDrop?: (tab: TabItem, event: React.DragEvent) => void;
  onDragEnd?: () => void;
  classNameOverride?: string;
}) => {
  const onSelect = () => {
    void chrome.windows.update(tab.windowId, { focused: true });
    void chrome.tabs.update(tab.id, { active: true });
  };

  const baseRadius = 4;
  const largeRadius = 6;

  return (
    <li
      className={`group flex items-center gap-2 px-2 py-1 my-0.5 cursor-pointer transition-colors bg-row hover:bg-row-hover ${
        tab.active ? "ring-1 ring-accent/50 ring-inset offset" : ""
      } ${classNameOverride ?? ""}`}
      draggable
      onDragStart={(e) => onDragStart?.(tab, e)}
      onDragOver={(e) => {
        if (onDragOver) {
          e.preventDefault();
          onDragOver(tab, e);
        }
      }}
      onDrop={(e) => {
        if (onDrop) {
          e.preventDefault();
          onDrop(tab, e);
        }
      }}
      onDragEnd={() => onDragEnd?.()}
      style={{
        borderTopLeftRadius: roundedTop ? largeRadius : baseRadius,
        borderTopRightRadius: roundedTop ? largeRadius : baseRadius,
        borderBottomLeftRadius: roundedBottom ? largeRadius : baseRadius,
        borderBottomRightRadius: roundedBottom ? largeRadius : baseRadius,
      }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onContextMenu={(e) => {
        if (onContextMenu) {
          e.preventDefault();
          onContextMenu(tab, e);
          return;
        }
        e.preventDefault();
        onSelect();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <img
          src={
            tab.favIconUrl ||
            (window.matchMedia?.("(prefers-color-scheme: dark)").matches
              ? placeholderIconDark
              : placeholderIconLight)
          }
          alt=""
          className="h-4 w-4 flex-shrink-0 rounded-sm"
          onError={(e) => {
            e.currentTarget.src = window.matchMedia?.("(prefers-color-scheme: dark)").matches
              ? placeholderIconDark
              : placeholderIconLight;
          }}
        />
        <span className="text-[11px] truncate" style={{ color: "var(--text)" }}>
          {tab.title || "Untitled"}
        </span>
      </div>
      <div className="flex items-center gap-0.5 flex-shrink-0">
        {tab.pinned && (
          <button
            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-panel-border text-muted hover:text-text-base transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              chrome.tabs.update(tab.id, { pinned: false });
            }}
            title="Unpin tab"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5l14 14M12 2v6m0 8v6M2 12h6m8 0h6" />
            </svg>
          </button>
        )}
        <button
          className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-panel-border text-muted hover:text-text-base transition-opacity"
          onClick={(e) => {
            e.stopPropagation();
            chrome.tabs.remove(tab.id);
          }}
          title="Close tab"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </li>
  );
};
