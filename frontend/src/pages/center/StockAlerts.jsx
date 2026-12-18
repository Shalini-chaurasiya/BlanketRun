import Panel from "../../components/ui/Panel.jsx";
import StatusChip from "../../components/ui/StatusChip.jsx";

export default function StockAlerts({ stock }) {
    const low = stock.filter((s) => s.available <= 5);

    return (
        <Panel>
            {low.length ? (
                <ul className="-my-3 divide-y divide-rule">
                    {low.map((s) => (
                        <li
                            key={s.itemType}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                        >
                            <span>
                                {s.item}, {s.available} available
                            </span>
                            <StatusChip
                                status="low"
                                label={s.available ? undefined : "Out of stock"}
                            />
                        </li>
                    ))}
                </ul>
            ) : (
                <p>Every item has more than 5 available.</p>
            )}
        </Panel>
    );
}
