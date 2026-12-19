export default function RequirementCard({ icon: Icon, title, value }) {
    return (
        <div
            className={
                "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition sm:flex-row sm:gap-4 " +
                (title === "Incoming"
                    ? "border-emerald-200 bg-sage"
                    : "border-stone-200/70 bg-white")
            }
        >
            <span className="rounded-xl bg-sage/80 p-2.5 text-primary">
                <Icon size={24} />
            </span>
            <div className="text-center sm:text-left">
                <strong className="block text-2xl font-bold text-primary tabular-nums">
                    {value}
                </strong>
                <span className="text-xs font-medium text-stone-600 sm:text-sm">
                    {title}
                </span>
            </div>
        </div>
    );
}
