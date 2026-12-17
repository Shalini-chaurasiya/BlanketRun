import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Save,
    TriangleAlert,
    CircleAlert,
    Info,
    X
} from "lucide-react";
import toast from "react-hot-toast";

import API from "../../services/api.js";

import PageHeader from "../../components/PageHeader.jsx";
import UrgencyBadge from "../../components/UrgencyBadge.jsx";

import { timeAgo } from "../../utils/timeAgo.js";

import UrgencyPicker from "./UrgencyPicker.jsx";
import {
    MAX_QTY,
    itemLabel,
    itemWord,
    todayIST,
    isValidQtyInput
} from "./needs.js";

const inputClass =
    "w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition bg-white";

const formFromNeed = (need) => ({
    qtyNeeded: String(need.qtyNeeded),
    urgency: need.urgency,
    deadline: need.deadline || ""
});

// Blueprint screen 32: edit a need, safely
const EditNeed = () => {

    const navigate = useNavigate();
    const { needId } = useParams();

    // The need as the server last told us (its version is what we send back)
    const [need, setNeed] = useState(null);
    const [loadState, setLoadState] = useState("loading"); // loading | ready | notFound | error

    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);

    // Set when someone else changed the need while this page was open
    const [conflict, setConflict] = useState(false);

    useEffect(() => {
        let ignore = false;

        API.get(`/needs/${encodeURIComponent(needId)}`)
            .then(({ data }) => {
                if (ignore) return;

                setNeed(data.need);
                setForm(formFromNeed(data.need));
                setLoadState("ready");
            })
            .catch((err) => {
                if (ignore) return;

                if (err.response?.status === 404) {
                    setLoadState("notFound");
                } else {
                    console.error("Could not load need:", err);
                    setLoadState("error");
                }
            });

        return () => {
            ignore = true;
        };
    }, [needId]);

    if (loadState !== "ready") {
        return (
            <div className="min-h-screen bg-cream px-4 py-10">
                <div className="max-w-xl mx-auto text-center">
                    {loadState === "loading" ? (
                        <div className="flex justify-center py-20" role="status" aria-label="Loading need">
                            <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
                            <TriangleAlert size={32} className="mx-auto text-red-500 mb-3" aria-hidden="true" />
                            <p className="text-gray-700 mb-4">
                                {loadState === "notFound"
                                    ? "Need not found."
                                    : "Could not load this need. Check your connection and try again."}
                            </p>
                            <Link to="/shelter/dashboard" className="text-secondary font-semibold hover:underline">
                                Back to dashboard
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    const qtyValid = isValidQtyInput(form.qtyNeeded);
    const qty = Number(form.qtyNeeded);

    const committed = need.qtyReceived + need.qtyIncoming;

    // Below what has arrived: not allowed
    const belowReceived = qtyValid && qty < need.qtyReceived;

    // Below what has arrived + is on the way: the extra will go elsewhere (spec 03)
    const surplus = qtyValid && !belowReceived && qty < committed
        ? Math.min(need.qtyIncoming, committed - qty)
        : 0;

    // Only send what changed
    const changes = {};

    if (qtyValid && qty !== need.qtyNeeded) changes.qtyNeeded = qty;
    if (form.urgency !== need.urgency) changes.urgency = form.urgency;
    if ((form.deadline || null) !== (need.deadline || null)) changes.deadline = form.deadline || null;

    const hasChanges = Object.keys(changes).length > 0;

    const canSave = qtyValid && !belowReceived && hasChanges && !saving;

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!qtyValid) {
            return toast.error(`Quantity must be a whole number from 1 to ${MAX_QTY}`);
        }

        if (form.deadline && form.deadline < todayIST()) {
            return toast.error("Deadline must be today or a later date");
        }

        if (!canSave) return;

        try {
            setSaving(true);

            await API.patch(`/needs/${encodeURIComponent(needId)}`, {
                version: need.version,
                ...changes
            });

            toast.success("Need updated");

            navigate("/shelter/dashboard");

        } catch (error) {

            const response = error.response;

            if (response?.status === 409 && response.data?.need) {
                // Someone changed it meanwhile: show the latest, keep the typed quantity
                const latest = response.data.need;

                setNeed(latest);
                setForm((prev) => ({
                    ...formFromNeed(latest),
                    qtyNeeded: prev.qtyNeeded
                }));
                setConflict(true);

                // The notice is at the top; on a phone Save is far below it
                window.scrollTo({ top: 0, behavior: "smooth" });

            } else if (response?.status === 404) {
                setLoadState("notFound");

            } else {
                toast.error(response?.data?.message || "Could not update the need");
            }

        } finally {
            setSaving(false);
        }
    };

    const label = itemLabel(need.item);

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
                    title={`Edit ${label.toLowerCase()} need`}
                    subtitle="Volunteers on the way see your change."
                >
                    <UrgencyBadge urgency={need.urgency} />
                </PageHeader>

                {conflict && (
                    <div
                        role="alert"
                        className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 flex gap-3"
                    >
                        <Info size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="text-sm leading-6">
                            <p className="font-semibold">This need changed while you were editing.</p>
                            <p>
                                The numbers below are the latest. Your quantity ({form.qtyNeeded}) is still in the box,
                                so check it and save again if it's still right.
                            </p>
                        </div>
                    </div>
                )}

                {/* Current numbers */}
                <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">
                    <dl className="grid grid-cols-4 gap-2 text-center">
                        {[
                            ["Requested", need.qtyNeeded],
                            ["Received", need.qtyReceived],
                            ["On the way", need.qtyIncoming],
                            ["Remaining", need.remaining]
                        ].map(([name, value]) => (
                            <div key={name} className="bg-cream rounded-xl py-3">
                                <dt className="text-xs text-gray-500">{name}</dt>
                                <dd className={`text-xl font-bold ${name === "Remaining" ? "text-primary" : ""}`}>{value}</dd>
                            </div>
                        ))}
                    </dl>

                    {need.previousQtyNeeded !== undefined && need.qtyChangedAt && (
                        <p className="text-sm text-gray-500 mt-3">
                            Changed from {need.previousQtyNeeded} to {need.qtyNeeded}, {timeAgo(need.qtyChangedAt)}
                        </p>
                    )}
                </section>

                {/* Form */}
                <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-8">
                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        className="space-y-6"
                    >

                        <div>
                            <label htmlFor="edit-qty" className="block text-sm font-semibold mb-2">
                                {label} needed in total
                            </label>
                            <input
                                id="edit-qty"
                                name="qtyNeeded"
                                type="number"
                                inputMode="numeric"
                                min={Math.max(1, need.qtyReceived)}
                                max={MAX_QTY}
                                step={1}
                                value={form.qtyNeeded}
                                onChange={handleChange}
                                aria-describedby="edit-qty-message"
                                className={inputClass}
                            />

                            <div id="edit-qty-message" aria-live="polite">
                                {!qtyValid && form.qtyNeeded !== "" && (
                                    <p className="text-sm text-red-600 mt-1.5">
                                        Enter a whole number from 1 to {MAX_QTY}.
                                    </p>
                                )}

                                {belowReceived && (
                                    <p className="text-sm text-red-600 mt-1.5 flex items-start gap-1.5">
                                        <CircleAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                                        You have already received {need.qtyReceived}. The need can't be lower.
                                    </p>
                                )}

                                {surplus > 0 && (
                                    <p className="text-sm text-amber-700 mt-1.5 flex items-start gap-1.5">
                                        <TriangleAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                                        {surplus} {itemWord(need.item, surplus)} on the way will be offered to other shelters.
                                    </p>
                                )}
                            </div>
                        </div>

                        <UrgencyPicker
                            value={form.urgency}
                            onChange={(urgency) => setForm({ ...form, urgency })}
                        />

                        <div>
                            <label htmlFor="edit-deadline" className="block text-sm font-semibold mb-2">
                                Needed by <span className="font-normal text-gray-400">(optional)</span>
                            </label>

                            <div className="flex gap-2">
                                <input
                                    id="edit-deadline"
                                    name="deadline"
                                    type="date"
                                    min={todayIST()}
                                    value={form.deadline}
                                    onChange={handleChange}
                                    className={inputClass}
                                />

                                {form.deadline && (
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, deadline: "" })}
                                        className="shrink-0 inline-flex items-center gap-1 px-3 rounded-xl border border-gray-300 text-sm text-gray-600 hover:text-primary hover:border-primary"
                                    >
                                        <X size={16} aria-hidden="true" />
                                        Remove
                                    </button>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={!canSave}
                            className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {saving ? (
                                <>
                                    <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save size={20} aria-hidden="true" />
                                    {hasChanges ? "Save changes" : "No changes yet"}
                                </>
                            )}
                        </button>

                    </form>
                </section>

            </div>

        </div>
    );
};

export default EditNeed;
