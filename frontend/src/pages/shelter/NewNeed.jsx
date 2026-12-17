import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ArrowLeft, Plus, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";

import API from "../../services/api.js";

import PageHeader from "../../components/PageHeader.jsx";

import { ITEMS } from "../../constants/items.js";

import UrgencyPicker from "./UrgencyPicker.jsx";
import { MAX_QTY, todayIST, isValidQtyInput } from "./needs.js";

const inputClass =
    "w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition bg-white";

// Blueprint screen 31: item, quantity, urgency, deadline
const NewNeed = () => {

    const navigate = useNavigate();

    // Items this shelter has no need for yet (one need per item)
    const [freeItems, setFreeItems] = useState(null);
    const [loadError, setLoadError] = useState(false);

    const [form, setForm] = useState({
        item: "",
        qtyNeeded: "",
        urgency: "medium",
        deadline: ""
    });

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let ignore = false;

        API.get("/needs/mine")
            .then(({ data }) => {
                if (ignore) return;

                const taken = new Set(data.needs.map((need) => need.item));
                const free = ITEMS.filter(({ key }) => !taken.has(key));

                setFreeItems(free);
                setForm((prev) => ({ ...prev, item: free[0]?.key || "" }));
            })
            .catch((err) => {
                if (ignore) return;

                console.error("Could not load needs:", err);
                setLoadError(true);
            });

        return () => {
            ignore = true;
        };
    }, []);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Same checks as the API
        if (!form.item) {
            return toast.error("Choose an item");
        }

        if (!isValidQtyInput(form.qtyNeeded)) {
            return toast.error(`Quantity must be a whole number from 1 to ${MAX_QTY}`);
        }

        if (form.deadline && form.deadline < todayIST()) {
            return toast.error("Deadline must be today or a later date");
        }

        const payload = {
            item: form.item,
            qtyNeeded: Number(form.qtyNeeded),
            urgency: form.urgency
        };

        if (form.deadline) {
            payload.deadline = form.deadline;
        }

        try {
            setSaving(true);

            await API.post("/needs", payload);

            toast.success("Need posted");

            navigate("/shelter/dashboard");

        } catch (error) {

            const response = error.response;

            toast.error(response?.data?.message || "Could not post the need");

            // Already has a need for this item: go and edit it
            if (response?.status === 409 && response.data?.needId) {
                navigate(`/shelter/needs/${encodeURIComponent(response.data.needId)}/edit`);
            }

        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-cream px-4 py-6 sm:px-8 sm:py-10">

            <div className="max-w-xl mx-auto space-y-6">

                <Link
                    to="/shelter/dashboard"
                    className="inline-flex items-center gap-2 text-gray-500 hover:text-primary"
                >
                    <ArrowLeft size={18} aria-hidden="true" />
                    Back to dashboard
                </Link>

                <PageHeader
                    title="New need"
                    subtitle="Tell volunteers what you're short of."
                />

                <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-8">

                    {loadError && (
                        <p className="text-gray-700 flex items-start gap-2">
                            <TriangleAlert size={20} className="text-red-500 shrink-0" aria-hidden="true" />
                            Could not load your needs. Go back and try again.
                        </p>
                    )}

                    {!loadError && freeItems === null && (
                        <div className="flex justify-center py-10" role="status" aria-label="Loading">
                            <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}

                    {!loadError && freeItems?.length === 0 && (
                        <p className="text-gray-700">
                            You have a need for every item. Edit them from the{" "}
                            <Link to="/shelter/dashboard" className="text-secondary font-semibold hover:underline">
                                dashboard
                            </Link>.
                        </p>
                    )}

                    {!loadError && freeItems?.length > 0 && (
                        <form
                            onSubmit={handleSubmit}
                            noValidate
                            className="space-y-6"
                        >

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="need-item" className="block text-sm font-semibold mb-2">
                                        Item
                                    </label>
                                    <select
                                        id="need-item"
                                        name="item"
                                        value={form.item}
                                        onChange={handleChange}
                                        className={inputClass}
                                    >
                                        {freeItems.map(({ key, label }) => (
                                            <option key={key} value={key}>{label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="need-qty" className="block text-sm font-semibold mb-2">
                                        Quantity
                                    </label>
                                    <input
                                        id="need-qty"
                                        name="qtyNeeded"
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={MAX_QTY}
                                        step={1}
                                        value={form.qtyNeeded}
                                        onChange={handleChange}
                                        placeholder="e.g. 50"
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <UrgencyPicker
                                value={form.urgency}
                                onChange={(urgency) => setForm({ ...form, urgency })}
                            />

                            <div>
                                <label htmlFor="need-deadline" className="block text-sm font-semibold mb-2">
                                    Needed by <span className="font-normal text-gray-400">(optional)</span>
                                </label>
                                <input
                                    id="need-deadline"
                                    name="deadline"
                                    type="date"
                                    min={todayIST()}
                                    value={form.deadline}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {saving ? (
                                    <>
                                        <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Posting...
                                    </>
                                ) : (
                                    <>
                                        <Plus size={20} aria-hidden="true" />
                                        Post need
                                    </>
                                )}
                            </button>

                        </form>
                    )}

                </section>

            </div>

        </div>
    );
};

export default NewNeed;
