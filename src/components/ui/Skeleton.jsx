export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card-surface p-5 h-28 bg-white">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-20 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface h-72 bg-white p-6">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="mt-6 h-48 rounded-xl bg-slate-100" />
        </div>
        <div className="card-surface h-72 bg-white p-6">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="mt-6 h-48 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
