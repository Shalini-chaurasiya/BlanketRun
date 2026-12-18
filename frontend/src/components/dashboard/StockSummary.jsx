import { Landmark, Box, Bookmark, Layers } from "lucide-react";
import { panel } from "./dashboardStyles.js";
import StatCard from "./StatCard.jsx";
export default function StockSummary({ centre, stock }) {
    const available = stock.reduce((n, s) => n + s.available, 0);
    const reserved = stock.reduce((n, s) => n + s.reserved, 0);
    return (
        <section
            aria-label="Inventory summary"
            className={
                panel + " grid grid-cols-3 items-center gap-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]"
            }
        >
            <div className="col-span-3 xl:col-span-1 flex items-center gap-4 pb-3 xl:pb-0 min-w-0">
                <span className="rounded-xl bg-[#dceecd] p-4 text-emerald-950">
                    <Landmark size={31} />
                </span>
                <div className="min-w-0">
                    <p className="text-sm">Collection Centre</p>
                    <p className="font-bold text-2xl break-words">{centre}</p>
                </div>
            </div>
            {[
                ["Stock", available + reserved, Box],
                ["Reserved", reserved, Bookmark],
                ["Available", available, Layers],
            ].map(([label, count, Icon]) => (
                <StatCard
                    key={label}
                    label={label}
                    count={count}
                    icon={Icon}
                    highlight={label === "Available"}
                />
            ))}
        </section>
    );
}
