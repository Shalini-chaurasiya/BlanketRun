import { Plus } from "lucide-react";
import Button from "../../components/ui/Button.jsx";
import Count from "../../components/ui/Count.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ItemIcon from "../../components/ui/ItemIcon.jsx";
import StatusChip from "../../components/ui/StatusChip.jsx";
import { itemCount, neededBy } from "../../components/ui/format.js";
import { labels } from "../../hooks/useInventory.js";

// Received, then on the way, out of what was asked for.
function Progress({ row }) {
    const share = (quantity) =>
        `${Math.min(100, (quantity / Math.max(1, row.requiredQuantity)) * 100)}%`;

    return (
        <div>
            <div
                aria-hidden="true"
                className="flex h-2.5 overflow-hidden rounded-control bg-slate-tint"
            >
                <span
                    className="bg-night transition-[width] duration-300"
                    style={{ width: share(row.receivedQuantity) }}
                />
                <span
                    className="bg-wool/50 transition-[width] duration-300"
                    style={{ width: share(row.reservedQuantity) }}
                />
            </div>
            <p className="mt-2">
                {row.receivedQuantity} of{" "}
                {itemCount(row.requiredQuantity, row.itemType)} received
                {row.reservedQuantity > 0 && `, ${row.reservedQuantity} on the way`}
            </p>
        </div>
    );
}

export default function MyRequirements({ rows, go, busy, save, overview = false }) {
    async function cancel(r) {
        if (
            window.confirm(
                "Cancel this need? Existing reservations will still need manual review.",
            )
        )
            await save("patch", "/" + r.requestId + "/cancel", { version: r.version });
    }

    const create = (
        <Button
            type="button"
            icon={Plus}
            disabled={busy}
            onClick={() => go("Create Requirement")}
        >
            Create requirement
        </Button>
    );

    if (!rows.length) {
        return (
            <EmptyState action={create}>
                You have not asked for anything yet. Create a requirement and
                volunteers can start bringing items.
            </EmptyState>
        );
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                {overview && <h2 className="text-xl">Shelter needs</h2>}
                {create}
            </div>
            <ul className="divide-y divide-rule overflow-hidden rounded-panel border border-rule bg-paper">
                {rows.map((r) => (
                    <li
                        key={r.requestId}
                        className={
                            "grid gap-x-6 gap-y-4 border-l-4 p-5 sm:grid-cols-[6rem_minmax(0,1fr)] lg:p-6 " +
                            (r.excessQuantity > 0 ? "border-l-brick" : "border-l-transparent")
                        }
                    >
                        <p className="flex items-baseline gap-2 sm:block">
                            <strong
                                className={
                                    "numeral text-4xl " +
                                    (r.remainingQuantity ? "" : "text-slate")
                                }
                            >
                                <Count value={r.remainingQuantity} />
                            </strong>
                            <span className="text-sm text-slate sm:mt-1 sm:block">
                                still needed
                            </span>
                        </p>
                        <div className="min-w-0 space-y-3">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                <h3 className="flex items-center gap-2 text-xl">
                                    <ItemIcon type={r.itemType} size={22} />
                                    {labels[r.itemType]}
                                </h3>
                                <StatusChip status={r.status} />
                                {r.excessQuantity > 0 && (
                                    <StatusChip
                                        status="changed"
                                        label={`Reassign ${r.excessQuantity}`}
                                    />
                                )}
                            </div>
                            <p className="flex flex-wrap gap-x-5 gap-y-1">
                                <span>{neededBy(r.requiredBy)}</span>
                                <span
                                    className={
                                        "font-semibold " +
                                        (r.priority === "High" ? "text-brick" : "")
                                    }
                                >
                                    {r.priority} priority
                                </span>
                            </p>
                            <Progress row={r} />
                            {r.description && (
                                <p className="max-w-[70ch] break-words text-slate">
                                    {r.description}
                                </p>
                            )}
                            {!r.cancelled && r.status !== "Fulfilled" && (
                                <div className="flex flex-wrap gap-3 pt-1">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        disabled={busy}
                                        onClick={() => go("Edit Remaining Need", r.requestId)}
                                    >
                                        Edit need
                                    </Button>
                                    {!overview && (
                                        <Button
                                            type="button"
                                            variant="danger"
                                            disabled={busy}
                                            onClick={() => cancel(r)}
                                        >
                                            Cancel need
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
