import { useState } from "react";
import { Search } from "lucide-react";
import DataTable from "../../components/dashboard/DataTable.jsx";
import {
    action,
    panel,
    linkButton,
    badge,
} from "../../components/dashboard/dashboardStyles.js";

export default function ManageInventory({ stock, navigate, setForm }) {
    const [search, setSearch] = useState("");
    const filtered = stock.filter((s) =>
        s.item.toLowerCase().includes(search.trim().toLowerCase()),
    );

    return (
        <section className={panel}>
            <div className="flex flex-wrap gap-4 justify-between mb-5">
                <label className="flex items-center gap-2">
                    <Search size={18} />
                    <input
                        aria-label="Search inventory"
                        placeholder="Search inventory"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="p-2 border-b border-stone-300"
                    />
                </label>
                <button className={action} onClick={() => navigate("Add Donation")}>
                    + Add stock
                </button>
            </div>
            <DataTable
                labels={["Item", "On hand", "Available", "Reserved", "Status", "Action"]}
            >
                {filtered.map((s) => (
                    <tr key={s.itemType}>
                        <td>{s.item}</td>
                        <td>{s.available + s.reserved}</td>
                        <td>{s.available}</td>
                        <td>{s.reserved}</td>
                        <td>
                            <span className={s.available <= 5 ? badge : "text-emerald-800"}>
                                {!s.available
                                    ? "Out of stock"
                                    : s.available <= 5
                                      ? "Low stock"
                                      : "Available"}
                            </span>
                        </td>
                        <td>
                            <button
                                className={linkButton}
                                onClick={() =>
                                    setForm({
                                        kind: "adjust",
                                        itemType: s.itemType,
                                        itemName: s.itemName
                                    })
                                }
                            >
                                Correct
                            </button>
                        </td>
                    </tr>
                ))}
            </DataTable>
            {!filtered.length && <p>No matching items.</p>}
        </section>
    );
}
