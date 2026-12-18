export default function RequirementCard({ icon: Icon, title, value }) {
    return (
        <div
            className={
                "flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-4 p-3 rounded-xl border border-stone-100 " +
                (title === "Incoming" ? "bg-[#e6f1da]" : "bg-white")
            }
        >
            <Icon size={30} className="text-emerald-950" />
            <div className="text-center sm:text-left">
                <strong className="block text-2xl">{value}</strong>
                <span className="text-xs sm:text-base">{title}</span>
            </div>
        </div>
    );
}
