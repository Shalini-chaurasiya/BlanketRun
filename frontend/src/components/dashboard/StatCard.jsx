export default function StatCard({ label, count, icon: Icon, highlight }) {
    return (
        <div
            className={
                "rounded-xl px-3 py-3.5 text-center transition " +
                (highlight
                    ? "bg-sage ring-1 ring-inset ring-emerald-200"
                    : "sm:border-l sm:border-stone-200 sm:rounded-none")
            }
        >
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium text-stone-600 sm:text-sm">
                <Icon size={18} className="text-primary" />
                {label}
            </div>
            <p className="mt-1 text-3xl font-bold text-primary tabular-nums">{count}</p>
        </div>
    );
}
