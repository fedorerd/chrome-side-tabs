import type { TabItem } from "../hooks/useTabs";

type Action =
  | string
  | { label: string; run: () => void }
  | {
      label: string;
      type: "submenu-group" | "submenu-window";
      submenu: Array<{ label: string; run: () => void }>;
    };

type Props = {
  menu: { tab: TabItem; x: number; y: number };
  actions: Action[];
  onClose: () => void;
};

export function TabContextMenu({ menu, actions, onClose }: Props) {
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
        className="absolute z-50 w-40 rounded border border-panel-border bg-panel shadow-lg py-1 text-[11px]"
        style={{ top: menu.y, left: menu.x }}
      >
        {actions.map((action, idx) => {
          if (typeof action === "string") {
            return <div key={`sep-${idx}`} className="min-h-px h-px bg-panel-border my-1" />;
          }

          if ("type" in action && action.type === "submenu-group") {
            return (
              <div key={`submenu-group-${idx}`} className="group/menu">
                <button className="w-full text-left px-2 py-1 hover:bg-row-hover text-[11px] flex items-center justify-between gap-2">
                  <span>{action.label}</span>
                  <span className="text-[8px] opacity-50 transition-transform duration-150 group-hover/menu:rotate-90">
                    ▶
                  </span>
                </button>
                <div className="hidden group-hover/menu:block group-focus-within/menu:block">
                  {action.submenu.map((sub, subIdx) => (
                    <button
                      key={`submenu-group-item-${subIdx}`}
                      className="w-full text-left px-4 py-1 hover:bg-row-hover text-[11px]"
                      onClick={() => void sub.run()}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          if ("type" in action && action.type === "submenu-window") {
            return (
              <div key={`submenu-window-${idx}`} className="group/menu">
                <button className="w-full text-left px-2 py-1 hover:bg-row-hover text-[11px] flex items-center justify-between gap-2">
                  <span>{action.label}</span>
                  <span className="text-[8px] opacity-50 transition-transform duration-150 group-hover/menu:rotate-90">
                    ▶
                  </span>
                </button>
                <div className="hidden group-hover/menu:block group-focus-within/menu:block">
                  {action.submenu.map((sub, subIdx) => (
                    <button
                      key={`submenu-window-item-${subIdx}`}
                      className="w-full text-left px-4 py-1 hover:bg-row-hover text-[11px]"
                      onClick={() => void sub.run()}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <button
              key={action.label}
              className="w-full text-left px-2 py-1 hover:bg-row-hover text-[11px]"
              onClick={() => {
                if ("run" in action) {
                  void action.run();
                }
              }}
            >
              {action.label}
            </button>
          );
        })}
      </div>
    </>
  );
}

