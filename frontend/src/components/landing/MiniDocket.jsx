import ItemIcon from "../ui/ItemIcon.jsx";
import StatusChip from "../ui/StatusChip.jsx";

// A small docket that teaches the status colours.
export default function MiniDocket({ statuses, note }) {
    return (
        <div className="flex overflow-hidden rounded-panel border border-rule bg-paper">
            <span className="flex shrink-0 flex-col items-center justify-center gap-1 border-r-2 border-dashed border-control/50 bg-stub-blanket px-3 py-3">
                <span className="numeral text-2xl">20</span>
                <ItemIcon type="blanket" size={18} />
            </span>
            <span className="flex min-w-0 flex-col items-start justify-center gap-1.5 px-3 py-3">
                {statuses.map((status) => (
                    <StatusChip key={status} status={status} />
                ))}
                <span className="text-sm text-slate">{note}</span>
            </span>
        </div>
    );
}
