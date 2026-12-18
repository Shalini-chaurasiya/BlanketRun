import { useRef, useState } from "react";
import toast from "react-hot-toast";
import Button from "../../components/ui/Button.jsx";
import ErrorNote from "../../components/ui/ErrorNote.jsx";
import Field from "../../components/ui/Field.jsx";
import Panel from "../../components/ui/Panel.jsx";
import { LoadingBlocks, Skeleton } from "../../components/ui/Skeleton.jsx";
import { control } from "../../components/ui/styles.js";

const indiaToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

export default function ScheduleDonation({
    choice,
    centres,
    centresLoading,
    centresError,
    refresh,
    add,
    busy,
    go,
}) {
    const [id, setId] = useState(choice?.centreId || centres[0]?.id || "");
    const donationId = useRef(crypto.randomUUID());
    const centre = centres.find((item) => item.id === id);
    const home = choice?.mode === "Home pickup";

    async function submit(event) {
        event.preventDefault();

        if (!centre) {
            toast.error("Select an available collection centre.");
            return;
        }

        const form = Object.fromEntries(new FormData(event.currentTarget));
        const address = (form.address || "").trim();

        if (
            new Date(`${form.date}T${form.time}:00+05:30`).getTime() <=
            Date.now()
        ) {
            toast.error("Choose a future time in India.");
            return;
        }

        if (home && address.length < 5) {
            toast.error("Enter a valid pickup address.");
            return;
        }

        await add({
            donationId: donationId.current,
            centreId: id,
            mode: choice.mode,
            itemType: form.itemType,
            quantity: Number(form.quantity),
            condition: form.condition,
            date: form.date,
            time: form.time,
            address: home ? address : "",
            notes: (form.notes || "").trim(),
        });
    }

    if (centresLoading) {
        return (
            <LoadingBlocks label="Loading collection centres…">
                <Skeleton className="h-96 max-w-3xl rounded-panel" />
            </LoadingBlocks>
        );
    }

    if (centresError) {
        return <ErrorNote onRetry={refresh}>{centresError}</ErrorNote>;
    }

    if (!centres.length) {
        return (
            <ErrorNote>
                No collection centres are available for this donation.
            </ErrorNote>
        );
    }

    if (!centre) {
        return (
            <ErrorNote>
                The selected collection centre is no longer available. Go back and
                choose another centre.
            </ErrorNote>
        );
    }

    return (
        <Panel
            as="form"
            className="grid max-w-3xl gap-5 sm:grid-cols-2"
            onSubmit={submit}
        >
            <Field
                label="Collection centre"
                className="sm:col-span-2"
                hint={centre.hours && `Opening hours: ${centre.hours} IST`}
            >
                <select
                    className={control}
                    value={id}
                    onChange={(event) => setId(event.target.value)}
                    required
                >
                    {centres.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.name}
                        </option>
                    ))}
                </select>
            </Field>

            <Field label="Item">
                <select name="itemType" className={control} required>
                    {["blanket", "jacket", "sweater", "gloves", "socks"].map(
                        (item) => (
                            <option key={item} value={item}>
                                {item[0].toUpperCase() + item.slice(1)}
                            </option>
                        ),
                    )}
                </select>
            </Field>
            <Field label="Quantity" error="Enter a number from 1 to 99999.">
                <input
                    className={control}
                    name="quantity"
                    type="number"
                    min="1"
                    max="99999"
                    defaultValue="1"
                    required
                />
            </Field>
            <Field label="Condition" className="sm:col-span-2">
                <select name="condition" className={control} required>
                    <option>Good</option>
                    <option>Needs mild cleaning</option>
                </select>
            </Field>
            {home && (
                <Field
                    label="Pickup address"
                    className="sm:col-span-2"
                    hint="Only the volunteer who claims the pickup and the centre see this."
                    error="Enter the full address, at least 5 characters."
                >
                    <textarea
                        className={control}
                        name="address"
                        rows={2}
                        required
                        minLength={5}
                        maxLength={300}
                    />
                </Field>
            )}
            <Field label="Date" error="Choose today or a later date.">
                <input
                    className={control}
                    type="date"
                    name="date"
                    min={indiaToday()}
                    required
                />
            </Field>
            <Field label="Time (IST)" error="Choose a time.">
                <input
                    key={id}
                    className={control}
                    type="time"
                    name="time"
                    defaultValue={centre.openingTime || "09:00"}
                    required
                />
            </Field>
            <Field label="Notes (optional)" className="sm:col-span-2">
                <textarea
                    className={control}
                    name="notes"
                    rows={3}
                    maxLength={500}
                />
            </Field>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
                <Button loading={busy} loadingLabel="Scheduling…">
                    {`Schedule ${choice.mode.toLowerCase()}`}
                </Button>
                <Button
                    type="button"
                    variant="quiet"
                    disabled={busy}
                    onClick={() => go("Donate Items")}
                >
                    Back to options
                </Button>
            </div>
        </Panel>
    );
}
