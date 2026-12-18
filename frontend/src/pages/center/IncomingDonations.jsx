import { Truck } from "lucide-react";
import DataTable from "../../components/dashboard/DataTable.jsx";
import {
    action,
    panel,
    badge,
    linkButton,
} from "../../components/dashboard/dashboardStyles.js";
import { getItemLabel } from "../../hooks/useInventory.js";
export default function IncomingDonations({
    records,
    overview,
    type,
    setType,
    setForm,
    navigate,
}) {
    const incoming = records.filter(
        (d) => d.status === "Expected" && (overview || d.mode === type),
    );
    const pickupStatus = (record) => {
        const labels = {
            Available: "Waiting for volunteer",
            Claimed: "Volunteer assigned",
            Collected: "Collected from donor",
            Delivered: "Delivered · ready to verify",
            Verified: "Verified",
        };
        return labels[record.pickupStatus] ||
            (record.mode === "Home pickup"
                ? "Waiting for volunteer"
                : "Drop-off");
    };

    return (
        <>
            {!overview && (
                <div className="flex gap-2">
                    {["Drop-off", "Home pickup"].map((t) => (
                        <button
                            key={t}
                            aria-pressed={type === t}
                            onClick={() => setType(t)}
                            className={
                                "px-5 py-3 rounded-xl font-semibold " +
                                (type === t ? "bg-[#d7ebc6]" : "bg-white")
                            }
                        >
                            {t}s
                        </button>
                    ))}
                </div>
            )}
            <section className={panel}>
                <div className="flex flex-wrap justify-between gap-4 mb-5">
                    <h2 className="flex gap-3 items-center text-xl font-bold">
                        <Truck />
                        {overview ? "Incoming Donations" : type + "s"}
                    </h2>
                    <button
                        className={linkButton}
                        onClick={() => setForm({ kind: "expected" })}
                    >
                        Schedule donation
                    </button>
                </div>
                {incoming.length ? (
                    <DataTable
                        labels={[
                            "ID",
                            "Type",
                            "Donor",
                            "Item",
                            "Expected Qty",
                            "Date",
                            "Pickup progress",
                            "Pickup address",
                            "Status",
                        ]}
                    >
                        {incoming.map((d) => (
                            <tr key={d.id}>
                                <td>{d.id.slice(0, 8)}</td>
                                <td>{d.mode}</td>
                                <td>{d.donor}</td>
                                <td>{getItemLabel(d.itemType, d.itemName)}</td>
                                <td>{d.expected}</td>
                                <td>{d.date}</td>
                                <td>{pickupStatus(d)}</td>
                                <td>
                                    {d.mode === "Home pickup"
                                        ? d.address || "Address unavailable"
                                        : "—"}
                                </td>
                                <td>
                                    <button
                                        className={badge}
                                        disabled={
                                            d.mode === "Home pickup" &&
                                            d.pickupStatus !== "Delivered"
                                        }
                                        onClick={() => setForm({ kind: "receive", row: d })}
                                    >
                                        {d.mode === "Home pickup" &&
                                        d.pickupStatus !== "Delivered"
                                            ? "Waiting for delivery"
                                            : "Expected · Verify"}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </DataTable>
                ) : (
                    <p>No expected donations yet.</p>
                )}
                <p className="mt-5 font-semibold">
                    Total expected: {incoming.reduce((n, d) => n + d.expected, 0)}
                </p>
            </section>
            {overview && (
                <button className={action} onClick={() => navigate("Add Donation")}>
                    + Add walk-in donation
                </button>
            )}
        </>
    );
}
