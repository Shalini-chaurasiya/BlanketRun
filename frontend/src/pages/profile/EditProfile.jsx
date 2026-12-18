import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import ProfileLayout from "./ProfileLayout.jsx";
import { fieldsFor, roles } from "./profileFields.js";

export default function EditProfile() {
    return <ProfileLayout>{account => <EditForm account={account} />}</ProfileLayout>;
}

function EditForm({ account }) {
    const { fetchUser, logout } = useAuth();
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);
    const pending = useRef(false);
    const fields = [["name", "Full name"], ...fieldsFor(account.role)];
    const input = "block w-full px-4 py-3 mt-2 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-emerald-200 outline-none font-normal";

    async function submit(event) {
        event.preventDefault();
        if (pending.current) return;
        const form = new FormData(event.currentTarget);
        const body = Object.fromEntries(fields.map(([key]) => [key, String(form.get(key)).trim()]));
        if (account.role === "shelter") body.capacity = Number(body.capacity);
        const token = sessionStorage.getItem("token");
        pending.current = true;
        setSaving(true);
        try {
            const { data } = await API.put("/users/profile", body);
            if (sessionStorage.getItem("token") !== token) return;
            if (!data.success) throw new Error("Save failed");
            toast.success("Profile updated");
            navigate("/profile", { replace: true });
            await fetchUser();
        } catch (error) {
            if (sessionStorage.getItem("token") !== token) return;
            if (error.response?.status === 401) {
                logout();
                toast.error("Please sign in again.");
            } else {
                toast.error(error.response?.data?.message || "Could not save. Please try again.");
            }
        } finally {
            pending.current = false;
            setSaving(false);
        }
    }

    return (
        <form onSubmit={submit} className="bg-white rounded-3xl shadow-lg p-6 sm:p-9">
            <h1 className="font-bold text-3xl text-primary">Edit profile</h1>
            <p className="text-gray-500 mt-2 break-words">{account.email} · {roles[account.role][0]}</p>
            <fieldset disabled={saving} className="grid sm:grid-cols-2 gap-5 mt-7">
                {fields.map(([key, label, type = "text"]) => {
                    const value = key === "name" ? account.name : account.profile?.[key];
                    return (
                        <label key={key} className="text-sm font-semibold">
                            {label}
                            {Array.isArray(type) ? (
                                <select className={input} required name={key} defaultValue={value || ""}>
                                    <option value="">Choose an option</option>
                                    {type.map(option => <option key={option} value={option}>{option}</option>)}
                                </select>
                            ) : (
                                <input className={input} name={key} type={type} defaultValue={value ?? ""} required
                                    min={type === "number" ? 1 : undefined}
                                    pattern={key === "phone" ? "[6-9][0-9]{9}" : key === "pincode" ? "[1-9][0-9]{5}" : undefined}
                                />
                            )}
                        </label>
                    );
                })}
                <div className="sm:col-span-2 flex items-center justify-end gap-5 mt-4">
                    {!saving && <Link to="/profile" className="text-primary">Cancel</Link>}
                    <button type="submit" disabled={saving} className="bg-primary text-white rounded-xl font-semibold py-3 px-6 disabled:opacity-60">
                        {saving ? "Saving…" : "Save changes"}
                    </button>
                </div>
            </fieldset>
        </form>
    );
}
