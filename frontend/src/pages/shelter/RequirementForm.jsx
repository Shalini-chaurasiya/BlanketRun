import { useState } from "react";
import { action, panel } from "../../components/dashboard/dashboardStyles.js";
import { labels } from "../../hooks/useInventory.js";
export default function RequirementForm({ row, save, busy, go }) {
    const [id] = useState(() => row?.requestId || crypto.randomUUID());
    const [total, setTotal] = useState(row?.requiredQuantity ?? "");
    const excess = Math.max(
        0,
        (row?.receivedQuantity || 0) + (row?.reservedQuantity || 0) - Number(total),
    );
    const field =
        "block mt-2 w-full bg-white rounded-xl border border-stone-300 p-3 font-normal focus:outline-emerald-800";
    async function submit(e) {
        e.preventDefault();
        const body = Object.fromEntries(new FormData(e.currentTarget));
        body.requiredQuantity = Number(total);
        const ok = row
            ? await save("patch", "/" + id, { ...body, version: row.version })
            : await save("post", "", { ...body, requestId: id });
        if (ok) go("My Requirements");
    }
    return (
        <form className={panel} onSubmit={submit}>
            <fieldset disabled={busy} className="grid sm:grid-cols-2 gap-6 font-semibold">
                {row && (
                    <div className="sm:col-span-2 bg-[#e5f1d9] p-4 rounded-xl">
                        Incoming {row.reservedQuantity} · Received {row.receivedQuantity}
                    </div>
                )}
                <label>
                    Item type
                    <select
                        className={field}
                        disabled={!!row}
                        name="itemType"
                        defaultValue={row?.itemType ?? ""}
                        required
                    >
                        <option value="" disabled>
                            Select clothing
                        </option>
                        {Object.entries(labels).map(([id, title]) => (
                            <option key={id} value={id}>
                                {title}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Total needed (including received)
                    <input
                        type="number"
                        className={field}
                        value={total}
                        min={Math.max(1, row?.receivedQuantity || 0)}
                        max={99999}
                        required
                        onChange={(e) => setTotal(e.target.value)}
                    />
                </label>
                {row && total !== "" && excess > 0 && (
                    <p role="alert" className="sm:col-span-2 bg-amber-100 p-4 rounded-xl">
                        {excess} incoming items require reassignment. Contact the delivery team.
                    </p>
                )}
                <label>
                    Urgency
                    <select
                        className={field}
                        name="priority"
                        defaultValue={row?.priority || "Medium"}
                    >
                        <option>High</option>
                        <option>Medium</option>
                        <option>Low</option>
                    </select>
                </label>
                <label>
                    Deadline
                    <input
                        type="date"
                        className={field}
                        required
                        name="requiredBy"
                        defaultValue={row?.requiredBy}
                    />
                </label>
                <label className="sm:col-span-2">
                    Description (optional)
                    <textarea
                        className={field}
                        name="description"
                        maxLength={500}
                        defaultValue={row?.description}
                    />
                </label>
                <div className="flex gap-5">
                    <button className={action}>
                        {busy ? "Saving…" : row ? "Save changes" : "+ Submit"}
                    </button>
                    <button type="button" onClick={() => go("My Requirements")}>
                        Cancel
                    </button>
                </div>
            </fieldset>
        </form>
    );
}
