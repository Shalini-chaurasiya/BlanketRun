import { useState } from "react";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import Panel from "../../components/ui/Panel.jsx";
import { control } from "../../components/ui/styles.js";
import { labels } from "../../hooks/useInventory.js";

export default function RequirementForm({ row, save, busy, go }) {
    const [id] = useState(() => row?.requestId || crypto.randomUUID());
    const [total, setTotal] = useState(row?.requiredQuantity ?? "");
    const excess = Math.max(
        0,
        (row?.receivedQuantity || 0) + (row?.reservedQuantity || 0) - Number(total),
    );
    const least = Math.max(1, row?.receivedQuantity || 0);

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
        <Panel as="form" className="max-w-3xl" onSubmit={submit}>
            <fieldset disabled={busy} className="grid gap-5 sm:grid-cols-2">
                {row && (
                    <p className="rounded-control bg-night-tint px-4 py-3 sm:col-span-2">
                        {row.receivedQuantity} received so far, {row.reservedQuantity} on
                        the way.
                    </p>
                )}
                <Field label="Item type" error="Choose what you need.">
                    <select
                        className={control}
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
                </Field>
                <Field
                    label="Total needed (including received)"
                    error={`Enter a number from ${least} to 99999.`}
                >
                    <input
                        type="number"
                        className={control}
                        value={total}
                        min={least}
                        max={99999}
                        required
                        onChange={(e) => setTotal(e.target.value)}
                    />
                </Field>
                {row && total !== "" && excess > 0 && (
                    <p
                        role="alert"
                        className="rounded-control bg-brick-tint px-4 py-3 sm:col-span-2"
                    >
                        {excess} of the items on the way will be too many. The volunteer is
                        told when you save.
                    </p>
                )}
                <Field label="Urgency">
                    <select
                        className={control}
                        name="priority"
                        defaultValue={row?.priority || "Medium"}
                    >
                        <option>High</option>
                        <option>Medium</option>
                        <option>Low</option>
                    </select>
                </Field>
                <Field label="Deadline" error="Choose the date you need it by.">
                    <input
                        type="date"
                        className={control}
                        required
                        name="requiredBy"
                        defaultValue={row?.requiredBy}
                    />
                </Field>
                <Field label="Description (optional)" className="sm:col-span-2">
                    <textarea
                        className={control}
                        name="description"
                        rows={3}
                        maxLength={500}
                        defaultValue={row?.description}
                    />
                </Field>
                <div className="flex flex-wrap gap-3 sm:col-span-2">
                    <Button loading={busy} loadingLabel="Saving…">
                        {row ? "Save changes" : "Create requirement"}
                    </Button>
                    <Button
                        type="button"
                        variant="quiet"
                        onClick={() => go("My Requirements")}
                    >
                        Cancel
                    </Button>
                </div>
            </fieldset>
        </Panel>
    );
}
