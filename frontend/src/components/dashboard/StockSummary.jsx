import { Bookmark, Box, Layers } from "lucide-react";
import StatTile from "../ui/StatTile.jsx";

export default function StockSummary({ stock }) {
    const available = stock.reduce((n, s) => n + s.available, 0);
    const reserved = stock.reduce((n, s) => n + s.reserved, 0);
    return (
        <section
            aria-label="Inventory summary"
            className="grid grid-cols-3 gap-2 sm:gap-4"
        >
            {[
                ["On hand", available + reserved, Box],
                ["Reserved", reserved, Bookmark],
                ["Available", available, Layers],
            ].map(([label, count, Icon]) => (
                <StatTile key={label} label={label} value={count} icon={Icon} />
            ))}
        </section>
    );
}
