import { useState } from "react";
import { Plus } from "lucide-react";
import DataTable from "../../components/dashboard/DataTable.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import StatusChip from "../../components/ui/StatusChip.jsx";
import { control } from "../../components/ui/styles.js";

const columns = [
    { label: "Item" },
    { label: "On hand", numeric: true },
    { label: "Reserved", numeric: true },
    { label: "Available", numeric: true },
    { label: "Status" },
    { label: "Action" },
];

const StockStatus = ({ available }) =>
    available > 5 ? (
        <StatusChip status="confirmed" label="In stock" />
    ) : (
        <StatusChip
            status="low"
            label={available ? "Low stock" : "Out of stock"}
        />
    );

export default function ManageInventory({ stock, navigate, setForm }) {
    const [search, setSearch] = useState("");
    const filtered = stock.filter((s) =>
        s.item.toLowerCase().includes(search.trim().toLowerCase()),
    );

    return (
        <Panel>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <label className="block w-full text-sm font-semibold sm:w-72">
                    Search inventory
                    <input
                        aria-label="Search inventory"
                        placeholder="Blankets, jackets…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={control}
                    />
                </label>
                <Button
                    type="button"
                    icon={Plus}
                    onClick={() => navigate("Add Donation")}
                >
                    Add stock
                </Button>
            </div>
            {filtered.length ? (
                <DataTable
                    columns={columns}
                    rows={filtered.map((s) => ({
                        key: s.itemType,
                        cells: [
                            <span key="item" className="font-semibold">
                                {s.item}
                            </span>,
                            s.available + s.reserved,
                            s.reserved,
                            s.available,
                            <StockStatus key="status" available={s.available} />,
                            <Button
                                key="action"
                                type="button"
                                variant="quiet"
                                className="-my-2.5 -mr-2 whitespace-nowrap md:-ml-2 md:mr-0"
                                onClick={() =>
                                    setForm({
                                        kind: "adjust",
                                        itemType: s.itemType,
                                        itemName: s.itemName,
                                    })
                                }
                            >
                                Correct count
                            </Button>,
                        ],
                    }))}
                />
            ) : (
                <p>No item matches that search.</p>
            )}
        </Panel>
    );
}
