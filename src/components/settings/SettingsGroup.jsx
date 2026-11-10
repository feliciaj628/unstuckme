// the shared Settings layout: rows joined in one rounded block, split by
// thin dividers (no gaps between rows)
export function SettingsGroup({ className = "", children }) {
  return (
    <div
      className={`pill rounded-xl overflow-hidden divide-y divide-(--card-border) ${className}`}
    >
      {children}
    </div>
  );
}

// one row: a title, an optional description (and extra lines under it,
// e.g. an error), and a control on the right
export function SettingRow({ title, desc, control, children }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="font-medium text-sm text-main">{title}</p>
        {desc && <p className="text-xs text-soft">{desc}</p>}
        {children}
      </div>
      {control}
    </div>
  );
}
