type Props = {
  query: string;
  onSearch: () => void;
};

export function EmptyState({ query, onSearch }: Props) {
  return (
    <li className="rounded border border-dashed px-3 py-4 text-center bg-card border-panel-border text-muted space-y-2">
      <div>{query ? "No tabs match." : "No open tabs."}</div>
      {query && (
        <button
          className="rounded border border-panel-border bg-panel px-2 py-1 text-[10px] hover:bg-row-hover"
          onClick={onSearch}
        >
          {query.startsWith("http") ? "Open" : `Search "${query}"`}
        </button>
      )}
    </li>
  );
}

