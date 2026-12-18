import { useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import Panel from "../../components/ui/Panel.jsx";
import { day } from "../../components/ui/format.js";
import { control } from "../../components/ui/styles.js";
import { getItemLabel, labels } from "../../hooks/useInventory.js";

const names = {
    walk: "Add walk-in donation",
    expected: "Schedule incoming donation",
    receive: "Verify donation",
    adjust: "Correct available stock",
    reserve: "Reserve outgoing pickup",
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

    const most =
        kind === "reserve" && selectedRequirement
            ? selectedRequirement.remainingQuantity
            : 99999;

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
        <Panel as="form" className="max-w-3xl" onSubmit={submit}>
            <fieldset disabled={busy}>
                <Button
                    type="button"
                    variant="quiet"
                    icon={ArrowLeft}
                    className="-ml-2"
                    onClick={close}
                >
                    Back
                </Button>
                <h2 className="mb-5 mt-2 text-2xl">{names[kind]}</h2>
                {receipt && (
                    <p className="mb-5 rounded-control bg-night-tint px-4 py-3">
                        {row
                            ? `${row.mode} from ${row.donor}, ${row.expected} expected`
                            : "Donor: unregistered walk-in"}
                    </p>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                    {row ? (
                        <>
                            <div>
                                <p className="text-sm font-semibold">Item type</p>
                                <p className="mt-1.5 py-2.5">
                                    {getItemLabel(row.itemType, row.itemName)}
                                </p>
                            </div>
                            <input type="hidden" name="itemType" value={row.itemType} />
                            {row.itemName && (
                                <input type="hidden" name="itemName" value={row.itemName} />
                            )}
                        </>
                    ) : (
                        <Field label="Item" error="Choose an item.">
                            <select
                                name="itemType"
                                className={control}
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
                                        {s.item} ({s.available} available)
                                    </option>
                                ))}
                                <option value="other">Other</option>
                            </select>
                        </Field>
                    )}
                    {!row && selectedItemType === "other" && (
                        <Field label="Custom item name" error="Enter a name for the item.">
                            <input
                                className={control}
                                name="itemName"
                                value={customItemName}
                                onChange={(event) => setCustomItemName(event.target.value)}
                                maxLength={80}
                                required
                            />
                        </Field>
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
                            <Field label="Donor name" error="Enter the donor’s name.">
                                <input
                                    required
                                    maxLength={100}
                                    className={control}
                                    name="donor"
                                />
                            </Field>
                            <Field label="Mode">
                                <select className={control} name="mode">
                                    <option>Drop-off</option>
                                    <option>Home pickup</option>
                                </select>
                            </Field>
                            <Field label="Expected date" error="Choose a date.">
                                <input
                                    type="date"
                                    required
                                    className={control}
                                    name="date"
                                />
                            </Field>
                        </>
                    )}
                    {kind === "reserve" && (
                        <>
                            <Field
                                label="Shelter requirement"
                                error="Choose the shelter this pickup is for."
                                hint={
                                    availableRequirements.length
                                        ? undefined
                                        : "No open requirement matches this item."
                                }
                            >
                                <select
                                    name="shelterRequestId"
                                    className={control}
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
                                            {requirement.shelterName}:{" "}
                                            {requirement.remainingQuantity}{" "}
                                            {(
                                                labels[requirement.itemType] ||
                                                requirement.itemType
                                            ).toLowerCase()}
                                            , due {day(requirement.requiredBy)}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field
                                label="Volunteer name"
                                error="Enter the volunteer’s name."
                            >
                                <input
                                    required
                                    name="volunteer"
                                    maxLength={100}
                                    className={control}
                                />
                            </Field>
                        </>
                    )}
                    {receipt && (
                        <Field
                            label="Condition"
                            error="Choose the condition."
                            hint="Only items marked Good increase available stock."
                        >
                            <select
                                name="condition"
                                required
                                defaultValue=""
                                className={control}
                            >
                                <option disabled value="">
                                    Select condition
                                </option>
                                <option>Good</option>
                                <option>Needs mild cleaning</option>
                                <option>Not usable</option>
                            </select>
                        </Field>
                    )}
                    {kind === "adjust" ? (
                        <Field
                            label="Change in units (+ or −)"
                            error="Enter how many to add or take away."
                        >
                            <input
                                className={control}
                                type="number"
                                name="delta"
                                min="-99999"
                                max="99999"
                                required
                                placeholder="e.g. -2 or 5"
                            />
                        </Field>
                    ) : (
                        <Field
                            label={receipt ? "Actual count" : "Quantity"}
                            error={`Enter a number from 1 to ${most}.`}
                        >
                            <input
                                className={control}
                                type="number"
                                name="quantity"
                                min="1"
                                max={most}
                                required
                                defaultValue={row?.expected}
                            />
                        </Field>
                    )}
                    {(receipt || kind === "adjust") && (
                        <Field
                            className="sm:col-span-2"
                            label={receipt ? "Notes (optional)" : "Reason for correction"}
                            error={receipt ? undefined : "Say why the count changed."}
                        >
                            <textarea
                                className={control}
                                name="notes"
                                rows={3}
                                maxLength={500}
                                required={!receipt}
                            />
                        </Field>
                    )}
                </div>
                <Button
                    className="mt-6"
                    disabled={busy}
                    loading={busy}
                    loadingLabel="Saving…"
                >
                    {receipt ? "Confirm receipt" : "Save"}
                </Button>
            </fieldset>
        </Panel>
    );
}
