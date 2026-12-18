import { action, panel, linkButton } from "../../components/dashboard/dashboardStyles.js";
import { getItemLabel } from "../../hooks/useInventory.js";
export default function OutgoingPickups({ records, setForm, busy, save }) {
    const pickups = records.filter((d) => d.status === "Reserved");

    return (
        <>
            <button className={action} onClick={() => setForm({ kind: "reserve" })}>
                Reserve pickup
            </button>
            {!pickups.length && <p>No pickups are ready.</p>}
            {pickups.map((d) => (
                <section className={panel} key={d.id}>
                    <h2 className="text-xl font-bold rounded-xl bg-[#e6f1da] p-4">
                        Pickup {d.id.slice(0, 8)} · Ready
                    </h2>
                    <p className="my-5">
                        {d.volunteer} · {getItemLabel(d.itemType, d.itemName)} × {d.quantity}
                    </p>
                    <div className="flex gap-5 flex-wrap">
                        {["handover", "cancel"].map((op) => (
                            <button
                                key={op}
                                disabled={busy}
                                className={op === "handover" ? action : linkButton}
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            op === "handover"
                                                ? "Confirm physical handover?"
                                                : "Release reserved items?",
                                        )
                                    )
                                        save("/pickups/" + d.id + "/" + op, {});
                                }}
                            >
                                {op === "handover" ? "Confirm Handover" : "Cancel pickup"}
                            </button>
                        ))}
                    </div>
                </section>
            ))}
        </>
    );
}
