import { useRef, useState } from "react";
import { Check, ArrowLeft } from "lucide-react";
import { getItemLabel, labels } from "../../hooks/useInventory.js";

const field =
    "mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-3 font-normal focus:outline-emerald-800";
const names = {
    walk: "Add Walk-in Donation",
    expected: "Schedule Incoming Donation",
    receive: "Verify Donation",
    adjust: "Correct Available Stock",
    reserve: "Reserve Outgoing Pickup",
};

export default function StockForm({ form, items, save, close, busy }) {
    const { kind, row } = form;
    const request = useRef(null);
    const [selectedItemType, setSelectedItemType] = useState(form.itemType || "");
    const [customItemName, setCustomItemName] = useState("");
    const [selectedShelterRequestId, setSelectedShelterRequestId] = useState("");
    const receipt = kind === "walk" || kind === "receive";
    const selectedItem = items.find(
        (item) => item.itemType === selectedItemType
    );
    const availableRequirements = (form.requirements || []).filter(
        (requirement) =>
            !selectedItemType || requirement.itemType === selectedItemType
    );
    const selectedRequirement = availableRequirements.find(
        (requirement) =>
            requirement.requestId === selectedShelterRequestId
    );

    function submit(e) {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        if (data.itemName) data.itemName = data.itemName.trim();
        if (data.notes) data.notes = data.notes.trim();
        if (kind === "adjust") data.delta = Number(data.delta);
        else data.quantity = Number(data.quantity);
        const fingerprint = JSON.stringify(data);
        if (request.current?.fingerprint !== fingerprint) {
            request.current = { fingerprint, id: crypto.randomUUID() };
        }
        const paths = {
            walk: "",
            expected: "/expected",
            receive: "/expected/" + row?.id + "/receive",
            reserve: "/pickups",
            adjust: "/" + data.itemType,
        };
        save(
            paths[kind],
            { ...data, requestId: request.current.id },
            kind === "adjust" ? "patch" : "post",
        );
    }
    return (
        <form
            onSubmit={submit}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-8 shadow-sm"
        >
            <fieldset disabled={busy}>
                <button
                    type="button"
                    className="inline-flex gap-2 items-center text-emerald-900"
                    onClick={close}
                >
                    <ArrowLeft size={17} />
                    Back
                </button>
                <h2 className="font-bold text-2xl my-5">{names[kind]}</h2>
                {receipt && (
                    <p className="bg-[#e6f1da] p-4 rounded-xl mb-5 font-medium">
                        {row
                            ? row.mode + " · " + row.donor + " · " + row.expected + " expected"
                            : "Donor · Unregistered walk-in"}
                    </p>
                )}
                <div className="grid sm:grid-cols-2 gap-5 font-medium">
                    {row ? (
                            <>
                                <p>
                            Item type
                            <br />
                                    {getItemLabel(row.itemType, row.itemName)}
                                </p>
                                <input type="hidden" name="itemType" value={row.itemType} />
                                {row.itemName && (
                                    <input type="hidden" name="itemName" value={row.itemName} />
                                )}
                            </>
                    ) : (
                        <label>
                                Item
                            <select
                                name="itemType"
                                className={field}
                                    value={selectedItemType}
                                    onChange={(event) => {
                                        setSelectedItemType(event.target.value);
                                        setSelectedShelterRequestId("");
                                    }}
                                required
                            >
                                <option value="" disabled>
                                    Choose an item
                                </option>
                                {items.map((s) => (
                                    <option key={s.itemType} value={s.itemType}>
                                        {s.item} · {s.available} available
                                    </option>
                                ))}
                                <option value="other">Other</option>
                            </select>
                        </label>
                    )}
                    {!row && selectedItemType === "other" && (
                        <label>
                            Custom item name
                            <input
                                className={field}
                                name="itemName"
                                value={customItemName}
                                onChange={(event) => setCustomItemName(event.target.value)}
                                maxLength={80}
                                required
                            />
                        </label>
                    )}
                    {!row && selectedItemType !== "other" && selectedItem?.itemName && (
                        <input
                            type="hidden"
                            name="itemName"
                            value={selectedItem.itemName}
                        />
                    )}
                    {kind === "expected" && (
                        <>
                            <label>
                                Donor name
                                <input
                                    required
                                    maxLength={100}
                                    className={field}
                                    name="donor"
                                />
                            </label>
                            <label>
                                Mode
                                <select className={field} name="mode">
                                    <option>Drop-off</option>
                                    <option>Home pickup</option>
                                </select>
                            </label>
                            <label>
                                Expected date
                                <input type="date" required className={field} name="date" />
                            </label>
                        </>
                    )}
                    {kind === "reserve" && (
                        <>
                            <label>
                                Shelter requirement
                                <select
                                    name="shelterRequestId"
                                    className={field}
                                    required
                                    value={selectedShelterRequestId}
                                    onChange={(event) =>
                                        setSelectedShelterRequestId(
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="" disabled>
                                        Choose an open requirement
                                    </option>
                                    {availableRequirements.map((requirement) => (
                                        <option
                                            key={requirement.requestId}
                                            value={requirement.requestId}
                                        >
                                            {requirement.shelterName} ·{" "}
                                            {labels[requirement.itemType] ||
                                                requirement.itemType} ·{" "}
                                            {requirement.remainingQuantity} needed ·{" "}
                                            due {requirement.requiredBy}
                                        </option>
                                    ))}
                                </select>
                                {!availableRequirements.length && (
                                    <span className="mt-1 block text-sm text-stone-600">
                                        No open requirement matches this item.
                                    </span>
                                )}
                            </label>
                            <label>
                                Volunteer name
                                <input
                                    required
                                    name="volunteer"
                                    maxLength={100}
                                    className={field}
                                />
                            </label>
                        </>
                    )}
                    {receipt && (
                        <label>
                            Condition
                            <select
                                name="condition"
                                required
                                defaultValue=""
                                className={field}
                            >
                                <option disabled value="">
                                    Select condition
                                </option>
                                <option>Good</option>
                                <option>Needs mild cleaning</option>
                                <option>Not usable</option>
                            </select>
                        </label>
                    )}
                    {kind === "adjust" ? (
                        <label>
                            Change in units (+ or −)
                            <input
                                className={field}
                                type="number"
                                name="delta"
                                min="-99999"
                                max="99999"
                                required
                                placeholder="e.g. -2 or 5"
                            />
                        </label>
                    ) : (
                        <label>
                            {receipt ? "Actual count" : "Quantity"}
                            <input
                                className={field}
                                type="number"
                                name="quantity"
                                min="1"
                                max={
                                    kind === "reserve" && selectedRequirement
                                        ? selectedRequirement.remainingQuantity
                                        : 99999
                                }
                                required
                                defaultValue={row?.expected}
                            />
                        </label>
                    )}
                    {(receipt || kind === "adjust") && (
                        <label className="sm:col-span-2">
                            {receipt ? "Notes (optional)" : "Reason for correction"}
                            <textarea
                                className={field}
                                name="notes"
                                maxLength={500}
                                required={!receipt}
                            />
                        </label>
                    )}
                </div>
                {receipt && (
                    <p className="mt-4 text-sm text-stone-600">
                        Only items marked Good increase available stock.
                    </p>
                )}
                <button
                    className="mt-6 rounded-xl bg-[#073e30] text-white font-semibold px-6 py-3 inline-flex gap-2 items-center disabled:opacity-60"
                    disabled={busy}
                >
                    <Check size={18} />
                    {busy ? "Saving…" : receipt ? "Confirm receipt" : "Save"}
                </button>
            </fieldset>
        </form>
    );
}
