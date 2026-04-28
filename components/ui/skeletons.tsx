export function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
      <div className="flex items-start justify-between">
        <div className="h-3.5 w-24 skeleton" />
        <div className="h-8 w-8 skeleton rounded-xl" />
      </div>
      <div className="h-7 w-32 skeleton" />
      <div className="h-3 w-16 skeleton" />
    </div>
  );
}

export function TableRowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="h-9 w-9 skeleton rounded-xl" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-48 skeleton" />
        <div className="h-3 w-32 skeleton" />
      </div>
      <div className="h-5 w-20 skeleton" />
    </div>
  );
}

export function ChartSkeleton({ height = 200 }: { height?: number }) {
  return (
    <div
      className="skeleton rounded-2xl w-full"
      style={{ height }}
    />
  );
}
