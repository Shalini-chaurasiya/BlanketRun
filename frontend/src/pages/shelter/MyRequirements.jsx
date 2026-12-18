import DataTable from "../../components/dashboard/DataTable.jsx";
import { action, badge, panel } from "../../components/dashboard/dashboardStyles.js";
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
                            <td>{r.requiredQuantity}</td>
                            <td>{r.reservedQuantity}</td>
                            <td>{r.receivedQuantity}</td>
                            <td>{r.remainingQuantity}</td>
                            <td>
                                <span
                                    className={
                                        r.priority === "High"
                                            ? "rounded-xl bg-orange-200 px-3 py-1"
                                            : badge
                                    }
                                >
                                    {r.priority}
                                </span>
                            </td>
                            <td>
                                {r.status}
                                {r.excessQuantity > 0 && (
                                    <p className="text-orange-800">Reassign {r.excessQuantity}</p>
                                )}
                            </td>
                            <td>
                                {!r.cancelled && r.status !== "Fulfilled" && (
                                    <div className="flex gap-3">
                                        <button
                                            className={action}
                                            disabled={busy}
                                            onClick={() => go("Edit Remaining Need", r.requestId)}
                                        >
                                            Edit
                                        </button>
                                        {!overview && (
                                            <button
                                                className="text-red-800"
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
                <p>No matching requirements.</p>
            )}
            <button
                className="mt-5 font-semibold underline text-emerald-900"
                disabled={busy}
                onClick={() => go("Create Requirement")}
            >
                + Create requirement
            </button>
        </section>
    );
}
