import { useState } from "react";
import toast from "react-hot-toast";
import { centres } from "../../hooks/useDonations.js";
import { panel, action, linkButton } from "../../components/dashboard/dashboardStyles.js";

const field = "mt-2 w-full rounded-xl border border-stone-300 bg-white p-3";
const indiaToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

export default function ScheduleDonation({ choice, add, go }) {
    const [id, setId] = useState(choice.centreId);
    const c = centres.find(x => x.id === id);
    const home = choice.mode === "Home pickup";

    function submit(e) {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        if (new Date(f.date + "T" + f.time + ":00+05:30").getTime() <= Date.now()) {
            return toast.error("Choose a future time in India.");
        }
        if (home && f.address.trim().length < 5) return toast.error("Enter a pickup address.");
        // Do not retain the demo pickup address.
        add({ kind: "items", mode: choice.mode, centreId: id, centre: c.name,
            itemType: f.itemType, quantity: Number(f.quantity), condition: f.condition,
            date: f.date, time: f.time });
    }

    return (
        <form className={panel + " max-w-2xl grid gap-5 sm:grid-cols-2"} onSubmit={submit}>
            <label className="sm:col-span-2">Collection centre
                <select className={field} value={id} onChange={e => setId(e.target.value)}>
                    {centres.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
            </label>
            <label>Item
                <select name="itemType" className={field}>
                    {["blanket","jacket","sweater","gloves","socks"].map(x =>
                        <option key={x} value={x}>{x}</option>)}
                </select>
            </label>
            <label>Quantity
                <input className={field} name="quantity" type="number" min="1" max="99999" defaultValue="1" required />
            </label>
            <label className="sm:col-span-2">Condition
                <select className={field} name="condition">
                    <option>Good</option><option>Needs mild cleaning</option>
                </select>
            </label>
            {home && <label className="sm:col-span-2">Pickup address (use a sample address)
                <textarea className={field} name="address" required minLength={5} maxLength={300} />
            </label>}
            <label>Date
                <input className={field} type="date" name="date" min={indiaToday()} required />
            </label>
            <label>Time (IST)
                <select className={field} name="time" key={id}>
                    {Array.from({ length: c.end - c.start }, (_, i) => {
                        const t = String(c.start + i).padStart(2, "0") + ":00";
                        return <option key={t}>{t}</option>;
                    })}
                </select>
            </label>
            <button className={action}>Schedule {choice.mode.toLowerCase()}</button>
            <button type="button" className={linkButton} onClick={() => go("Donate Items")}>Back to options</button>
        </form>
    );
}
