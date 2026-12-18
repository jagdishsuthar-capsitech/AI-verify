function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-(--app-border) bg-(--app-surface) p-5 transition-colors duration-300">
      <div className="flex items-center justify-between">
        <p className="text-sm text-(--app-muted)">{title}</p>

        <div className={`rounded-lg p-2 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h2 className="mt-4 text-3xl font-bold text-(--app-text)">
        {value}
      </h2>

      <p className="mt-2 text-xs text-(--app-muted)">{subtitle}</p>
    </div>
  );
}

export default StatCard;
