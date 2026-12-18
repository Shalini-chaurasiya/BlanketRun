import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { panel, action, linkButton } from "../../components/dashboard/dashboardStyles.js";

const field = "mt-2 w-full rounded-xl border border-stone-300 bg-white p-3";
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
        return <p role="status">Loading collection centres…</p>;
    }

    if (centresError) {
        return (
            <p role="alert" className={panel}>
                {centresError}{" "}
                <button type="button" className={linkButton} onClick={refresh}>
                    Retry
                </button>
            </p>
        );
    }

    if (!centres.length) {
        return (
            <p role="alert" className={panel}>
                No collection centres are available for this donation.
            </p>
        );
    }

    if (!centre) {
        return (
            <p role="alert" className={panel}>
                The selected collection centre is no longer available. Go back and
                choose another centre.
            </p>
        );
    }

    return (
        <form
            className={panel + " grid max-w-2xl gap-5 sm:grid-cols-2"}
            onSubmit={submit}
        >
            <label className="sm:col-span-2">
                Collection centre
                <select
                    className={field}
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
                {centre.hours && (
                    <span className="mt-1 block text-sm text-stone-600">
                        Opening hours: {centre.hours} IST
                    </span>
                )}
            </label>

            <label>
                Item
                <select name="itemType" className={field} required>
                    {["blanket", "jacket", "sweater", "gloves", "socks"].map(
                        (item) => (
                            <option key={item} value={item}>
                                {item[0].toUpperCase() + item.slice(1)}
                            </option>
                        ),
                    )}
                </select>
            </label>
            <label>
                Quantity
                <input
                    className={field}
                    name="quantity"
                    type="number"
                    min="1"
                    max="99999"
                    defaultValue="1"
                    required
                />
            </label>
            <label className="sm:col-span-2">
                Condition
                <select name="condition" className={field} required>
                    <option>Good</option>
                    <option>Needs mild cleaning</option>
                </select>
            </label>
            {home && (
                <label className="sm:col-span-2">
                    Pickup address
                    <textarea
                        className={field}
                        name="address"
                        required
                        minLength={5}
                        maxLength={300}
                    />
                </label>
            )}
            <label>
                Date
                <input
                    className={field}
                    type="date"
                    name="date"
                    min={indiaToday()}
                    required
                />
            </label>
            <label>
                Time (IST)
                <input
                    key={id}
                    className={field}
                    type="time"
                    name="time"
                    defaultValue={centre.openingTime || "09:00"}
                    required
                />
            </label>
            <label className="sm:col-span-2">
                Notes (optional)
                <textarea
                    className={field}
                    name="notes"
                    maxLength={500}
                />
            </label>
            <button className={action} disabled={busy}>
                {busy ? "Scheduling…" : `Schedule ${choice.mode.toLowerCase()}`}
            </button>
            <button
                type="button"
                className={linkButton}
                disabled={busy}
                onClick={() => go("Donate Items")}
            >
                Back to options
            </button>
        </form>
    );
}
