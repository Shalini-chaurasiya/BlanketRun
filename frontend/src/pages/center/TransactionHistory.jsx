import { useState } from "react";
import { panel } from "../../components/dashboard/dashboardStyles.js";
import DataTable from "../../components/dashboard/DataTable.jsx";
import { getItemLabel } from "../../hooks/useInventory.js";
export default function TransactionHistory({ stock, records }) {
    const [filter, setFilter] = useState("");
    const [itemFilter, setItemFilter] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const history = records.filter((d) => {
        const date = new Date(d.updatedAt).toLocaleDateString("sv-SE");
        return (
            d.status !== "Expected" &&
            (!filter || d.status === filter) &&
            (!itemFilter || d.itemType === itemFilter) &&
            (!from || date >= from) &&
            (!to || date <= to)
        );
    });

    return (
        <section className={panel}>
            <div className="flex flex-wrap gap-4 mb-6 [&_input]:border [&_select]:border [&_select]:rounded [&_input]:rounded">
                <select
                    aria-label="Type"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                >
                    <option value="">All types</option>
                    {[
                        "Walk-in",
                        "Received",
                        "Correction",
                        "Reserved",
                        "Released",
                        "Outgoing",
                        "Delivered",
                        "Return Pending",
                        "Return Requested",
                        "Returned",
                        "Reassigned",
                        "Cancelled",
                    ].map((t) => (
                        <option key={t}>{t}</option>
                    ))}
                </select>
                <select
                    aria-label="Item"
                    value={itemFilter}
                    onChange={(e) => setItemFilter(e.target.value)}
                >
                    <option value="">All items</option>
                    {stock.map((s) => (
                        <option key={s.itemType} value={s.itemType}>
                            {s.item}
                        </option>
                    ))}
                </select>
                <label>
                    From{" "}
                    <input
                        type="date"
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                    />
                </label>
                <label>
                    To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
            </div>
            {history.length ? (
                <DataTable labels={["Type", "Item", "Count", "Details", "Last updated"]}>
                    {history.map((d) => (
                        <tr key={d.id}>
                            <td>{d.status}</td>
                            <td>{getItemLabel(d.itemType, d.itemName)}</td>
                            <td>{d.quantity || d.originalQuantity || d.expected}</td>
                            <td className="whitespace-normal break-words">
                                {[d.donor, d.volunteer, d.condition, d.notes]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </td>
                            <td>{new Date(d.updatedAt).toLocaleString("en-IN")}</td>
                        </tr>
                    ))}
                </DataTable>
            ) : (
                <p>No matching records.</p>
            )}
        </section>
    );
}
