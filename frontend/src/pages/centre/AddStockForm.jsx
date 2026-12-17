import { useState } from "react";

import { Plus } from "lucide-react";
import toast from "react-hot-toast";

import API from "../../services/api.js";

import { ITEMS, MAX_PER_ITEM, MAX_NOTE } from "../../constants/items.js";

const EMPTY_FORM = {
    blankets: "0",
    jackets: "0",
    sweaters: "0",
    note: ""
};

const isValidCount = (value) =>
    /^\d+$/.test(value.trim()) && Number(value) <= MAX_PER_ITEM;

// Blueprint screen 18: one form, no donor details
const AddStockForm = ({ onAdded }) => {

    const [form, setForm] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Same checks as the API, so most mistakes never reach the server
        const badItem = ITEMS.find(({ key }) => !isValidCount(form[key]));

        if (badItem) {
            return toast.error(
                `${badItem.label}: enter a whole number from 0 to ${MAX_PER_ITEM}`
            );
        }

        const items = Object.fromEntries(
            ITEMS.map(({ key }) => [key, Number(form[key])])
        );

        if (Object.values(items).every((count) => count === 0)) {
            return toast.error("Add at least one item");
        }

        if (form.note.trim().length > MAX_NOTE) {
            return toast.error(`Note must be ${MAX_NOTE} characters or fewer`);
        }

        const payload = { items };

        if (form.note.trim()) {
            payload.note = form.note.trim();
        }

        try {
            setLoading(true);

            const { data } = await API.post("/bundles", payload);

            toast.success("Stock added");

            setForm(EMPTY_FORM);

            onAdded(data.bundle);

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Could not add stock"
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">

            <h2 className="text-lg font-bold text-primary">
                Add stock
            </h2>

            <p className="text-sm text-gray-500 mt-1 mb-5">
                One pile that a volunteer can take in one trip.
            </p>

            <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-5"
            >

                <div className="grid grid-cols-3 gap-3">
                    {ITEMS.map(({ key, label }) => (
                        <div key={key}>
                            <label
                                htmlFor={`stock-${key}`}
                                className="block text-sm font-semibold mb-2"
                            >
                                {label}
                            </label>

                            <input
                                id={`stock-${key}`}
                                name={key}
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={MAX_PER_ITEM}
                                step={1}
                                value={form[key]}
                                onChange={handleChange}
                                onFocus={(e) => e.target.select()}
                                className="w-full border border-gray-300 rounded-xl px-3 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                            />
                        </div>
                    ))}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label
                            htmlFor="stock-note"
                            className="block text-sm font-semibold"
                        >
                            Note <span className="font-normal text-gray-400">(optional)</span>
                        </label>

                        <span
                            className={`text-xs ${form.note.trim().length > MAX_NOTE ? "text-red-600" : "text-gray-400"}`}
                            aria-live="polite"
                        >
                            {form.note.trim().length}/{MAX_NOTE}
                        </span>
                    </div>

                    <input
                        id="stock-note"
                        name="note"
                        type="text"
                        value={form.note}
                        onChange={handleChange}
                        placeholder="e.g. kids' sizes, near back gate"
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <>
                            <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Adding...
                        </>
                    ) : (
                        <>
                            <Plus size={20} aria-hidden="true" />
                            Add stock
                        </>
                    )}
                </button>

            </form>

        </section>
    );
};

export default AddStockForm;
