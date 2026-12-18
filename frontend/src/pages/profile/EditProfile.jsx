import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import API from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import Panel from "../../components/ui/Panel.jsx";
import { control } from "../../components/ui/styles.js";
import ProfileLayout from "./ProfileLayout.jsx";
import { fieldsFor, optionLabel, roles } from "./profileFields.js";

const errors = {
    phone: "Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.",
    pincode: "Enter a 6-digit PIN code that does not start with 0.",
    capacity: "Enter a whole number, 1 or more.",
    mapsLink: "Paste the full link, starting with https://."
};

export default function EditProfile() {
    return <ProfileLayout>{account => <EditForm account={account} />}</ProfileLayout>;
}

function EditForm({ account }) {
    const { fetchUser, logout } = useAuth();
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);
    const pending = useRef(false);
    const fields = [["name", "Full name"], ...fieldsFor(account.role)];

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
        <Panel as="form" onSubmit={submit}>
            <h1 className="text-2xl">Edit profile</h1>
            <p className="mt-1 break-words text-slate">
                {roles[account.role][0]} account for {account.email}
            </p>
            <fieldset disabled={saving} className="mt-6 grid gap-5 sm:grid-cols-2">
                {fields.map(([key, label, type = "text"]) => {
                    const value = key === "name" ? account.name : account.profile?.[key];
                    return (
                        <Field
                            key={key}
                            label={label}
                            error={errors[key] || "This cannot be empty."}
                        >
                            {Array.isArray(type) ? (
                                <select className={control} required name={key} defaultValue={value || ""}>
                                    <option value="">Choose an option</option>
                                    {type.map((option) => (
                                        <option key={option} value={option}>
                                            {optionLabel(option)}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <input className={control} name={key} type={type} defaultValue={value ?? ""} required
                                    min={type === "number" ? 1 : undefined}
                                    pattern={key === "phone" ? "[6-9][0-9]{9}" : key === "pincode" ? "[1-9][0-9]{5}" : undefined}
                                />
                            )}
                        </Field>
                    );
                })}
                <div className="mt-2 flex flex-wrap gap-3 sm:col-span-2">
                    <Button type="submit" loading={saving} loadingLabel="Saving…">
                        Save changes
                    </Button>
                    {!saving && (
                        <Button to="/profile" variant="quiet">
                            Cancel
                        </Button>
                    )}
                </div>
            </fieldset>
        </Panel>
    );
}
