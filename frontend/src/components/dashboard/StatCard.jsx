export default function StatCard({ label, count, icon: Icon, highlight }) {
    return (
        <div
            className={
                "text-center py-3 " +
                (highlight ? "rounded-xl bg-[#e7f4d9]" : "sm:border-l border-stone-200")
            }
        >
            <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 text-xs sm:text-base font-medium">
                <Icon size={20} className="text-emerald-950" />
                {label}
            </div>
            <p className="text-3xl font-bold mt-1">{count}</p>
        </div>
    );
}
