import { badge, panel, linkButton } from "../dashboard/dashboardStyles.js";

export default function DonationList({ rows, cancel }) {
    if (!rows.length) return <p className={panel}>No donations here yet.</p>;
    return (
        <ul className={panel + " divide-y divide-stone-200"}>
            {rows.map(r => (
                <li key={r.id} className="py-4 flex flex-wrap items-center gap-3">
                    <div className="grow">
                        <h3 className="font-semibold">
                            {r.mode} · {r.itemType} × {r.quantity}
                        </h3>
                        <p className="text-sm text-stone-600">
                            {r.centre} · {r.date} · {r.time} IST
                        </p>
                    </div>
                    <span className={badge}>{r.status}</span>
                    {cancel && r.status === "Scheduled" &&
                        <button className={linkButton} onClick={() => {
                            if (window.confirm("Cancel this demo booking?")) cancel(r.id);
                        }}>Cancel</button>}
                </li>
            ))}
        </ul>
    );
}
