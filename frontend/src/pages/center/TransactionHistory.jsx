import { useState } from "react";
import DataTable from "../../components/dashboard/DataTable.jsx";
import Field from "../../components/ui/Field.jsx";
import Panel from "../../components/ui/Panel.jsx";
import StatusChip from "../../components/ui/StatusChip.jsx";
import { dateTime } from "../../components/ui/format.js";
import { statusFor } from "../../components/ui/status.js";
import { control } from "../../components/ui/styles.js";
import { getItemLabel } from "../../hooks/useInventory.js";

const columns = [
    { label: "Type" },
    { label: "Item" },
    { label: "Count", numeric: true },
    { label: "Details" },
    { label: "Last updated" },
];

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
        <Panel>
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Field label="Type">
                    <select
                        aria-label="Type"
                        className={control}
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
                            <option key={t} value={t}>
                                {statusFor(t).label}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Item">
                    <select
                        aria-label="Item"
                        className={control}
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
            {history.length ? (
                <DataTable
                    columns={columns}
                    rows={history.map((d) => ({
                        key: d.id,
                        cells: [
                            <StatusChip key="type" status={d.status} />,
                            getItemLabel(d.itemType, d.itemName),
                            d.quantity || d.originalQuantity || d.expected,
                            [d.donor, d.volunteer, d.condition, d.notes]
                                .filter(Boolean)
                                .join(", ") || "—",
                            dateTime(d.updatedAt),
                        ],
                    }))}
                />
            ) : (
                <p>No record matches these filters.</p>
            )}
        </Panel>
    );
}
