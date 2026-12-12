export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 animate-pulse"
    >
      <div className="h-36 rounded-xl bg-slate-200" />
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="space-y-2">
        <div className="h-4 w-1/2 rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
      <div className="flex justify-between items-center pt-2">
        <div className="h-6 w-20 rounded bg-slate-200" />
        <div className="h-9 w-28 rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}
