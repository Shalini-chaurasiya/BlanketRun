import { useState } from "react";
import { getItemLabel, labels } from "../../hooks/useInventory.js";
import DataTable from "../../components/dashboard/DataTable.jsx";
import { panel } from "../../components/dashboard/dashboardStyles.js";

const getDateFilterValue = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const getTimestamp = (value) => {
    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? 0 : timestamp;
};

export default function DeliveryHistory({ deliveries }) {
    const [item, setItem] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const rows = deliveries
        .filter((d) => {
            const date = getDateFilterValue(d.receivedAt);
            return (
                (!item || item === d.itemType) &&
                (!from || (date && date >= from)) &&
                (!to || (date && date <= to))
            );
        })
        .sort((a, b) => getTimestamp(b.receivedAt) - getTimestamp(a.receivedAt));
    return (
        <section className={panel}>
            <div className="flex flex-wrap gap-5 mb-6">
                <label>
                    Item{" "}
                    <select value={item} onChange={(e) => setItem(e.target.value)}>
                        <option value="">All</option>
                        {Object.entries(labels).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    From{" "}
                    <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label>
                    To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
            </div>
            {rows.length ? (
                <DataTable
                    labels={["Delivery", "Item", "Expected", "Received", "Confirmed on", "Notes"]}
                >
                    {rows.map((d) => (
                        <tr key={d.requestId + d.deliveryId}>
                            <td>{d.deliveryId}</td>
                            <td>{getItemLabel(d.itemType)}</td>
                            <td>{d.quantity}</td>
                            <td>{d.actualQuantity}</td>
                            <td>
                                {getTimestamp(d.receivedAt)
                                    ? new Date(d.receivedAt).toLocaleString("en-IN")
                                    : "—"}
                            </td>
                            <td>{d.notes}</td>
                        </tr>
                    ))}
                </DataTable>
            ) : (
                <p>No confirmed deliveries for this selection.</p>
            )}
        </section>
    );
}
