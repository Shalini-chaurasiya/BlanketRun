import { useState } from "react";
import { getItemLabel, labels } from "../../hooks/useInventory.js";
import DataTable from "../../components/dashboard/DataTable.jsx";
import Field from "../../components/ui/Field.jsx";
import Panel from "../../components/ui/Panel.jsx";
import { dateTime } from "../../components/ui/format.js";
import { control } from "../../components/ui/styles.js";

const columns = [
    { label: "Delivery" },
    { label: "Item" },
    { label: "Expected", numeric: true },
    { label: "Received", numeric: true },
    { label: "Confirmed on" },
    { label: "Notes" },
];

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
        <Panel>
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <Field label="Item">
                    <select
                        className={control}
                        value={item}
                        onChange={(e) => setItem(e.target.value)}
                    >
                        <option value="">All</option>
                        {Object.entries(labels).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="From">
                    <input
                        className={control}
                        type="date"
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                    />
                </Field>
                <Field label="To">
                    <input
                        className={control}
                        type="date"
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                    />
                </Field>
            </div>
            {rows.length ? (
                <DataTable
                    columns={columns}
                    rows={rows.map((d) => ({
                        key: d.requestId + d.deliveryId,
                        cells: [
                            <span key="id" className="block break-all md:w-32">
                                {d.deliveryId}
                            </span>,
                            getItemLabel(d.itemType),
                            d.quantity,
                            d.actualQuantity,
                            dateTime(d.receivedAt),
                            d.notes || "—",
                        ],
                    }))}
                />
            ) : (
                <p>
                    {deliveries.length
                        ? "No confirmed delivery matches these filters."
                        : "No confirmed deliveries yet. They move here once you confirm receipt."}
                </p>
            )}
        </Panel>
    );
}
