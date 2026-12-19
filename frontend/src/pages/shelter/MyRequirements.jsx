import DataTable from "../../components/dashboard/DataTable.jsx";
import {
    action,
    getStatusBadge,
    getUrgencyBadge,
    linkButton,
    panel,
} from "../../components/dashboard/dashboardStyles.js";
import { labels } from "../../hooks/useInventory.js";
export default function MyRequirements({ rows, go, busy, save, overview = false }) {
    async function cancel(r) {
        if (
            window.confirm(
                "Cancel this need? Existing reservations will still need manual review.",
            )
        )
            await save("patch", "/" + r.requestId + "/cancel", { version: r.version });
    }
    return (
        <section className={panel}>
            <h2 className="text-xl font-bold rounded-xl p-3 bg-[#dceccc] mb-4">
                {overview ? "Shelter needs" : "Clothing requirements"}
            </h2>
            {rows.length ? (
                <DataTable
                    labels={[
                        "Item",
                        "Requested",
                        "Incoming",
                        "Received",
                        "Remaining",
                        "Urgency",
                        "Status",
                        "Action",
                    ]}
                >
                    {rows.map((r) => (
                        <tr key={r.requestId}>
                            <td>
                                <b>{labels[r.itemType]}</b>
                                <p className="text-sm">{r.requiredBy}</p>
                                {r.description && (
                                    <p className="max-w-56 whitespace-normal break-words">
                                        {r.description}
                                    </p>
                                )}
                            </td>
                            <td className="tabular-nums">{r.requiredQuantity}</td>
                            <td className="tabular-nums">{r.reservedQuantity}</td>
                            <td className="tabular-nums">{r.receivedQuantity}</td>
                            <td className="tabular-nums font-semibold">{r.remainingQuantity}</td>
                            <td>
                                <span className={getUrgencyBadge(r.priority)}>
                                    {r.priority}
                                </span>
                            </td>
                            <td>
                                <span className={getStatusBadge(r.status)}>
                                    {r.status}
                                </span>
                                {r.excessQuantity > 0 && (
                                    <p className="mt-1 text-xs font-semibold text-orange-800">
                                        Reassign {r.excessQuantity}
                                    </p>
                                )}
                            </td>
                            <td>
                                {!r.cancelled && r.status !== "Fulfilled" && (
                                    <div className="flex items-center gap-2">
                                        <button
                                            className={action}
                                            disabled={busy}
                                            onClick={() => go("Edit Remaining Need", r.requestId)}
                                        >
                                            Edit
                                        </button>
                                        {!overview && (
                                            <button
                                                className="inline-flex min-h-[38px] items-center rounded-lg px-2.5 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                                                disabled={busy}
                                                onClick={() => cancel(r)}
                                            >
                                                Cancel
                                            </button>
                                        )}
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                </DataTable>
            ) : (
                <p className="rounded-xl bg-cream/70 p-6 text-center text-stone-600">
                    No matching requirements yet.
                </p>
            )}
            <button
                className={linkButton + " mt-5"}
                disabled={busy}
                onClick={() => go("Create Requirement")}
            >
                + Create requirement
            </button>
        </section>
    );
}
