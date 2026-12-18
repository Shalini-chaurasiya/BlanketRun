import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router-dom";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Panel from "../../components/ui/Panel.jsx";
import SimpleBar from "../../components/ui/SimpleBar.jsx";
import Steps from "../../components/ui/Steps.jsx";
import { control } from "../../components/ui/styles.js";

// What each role is called, and why we ask for these details.
const roleConfig = {
    donor: {
        title: "Donor",
        line: "A volunteer uses this to find you when you ask for a home pickup.",
    },
    volunteer: {
        title: "Volunteer",
        line: "Centres and shelters use this to reach you about a pickup.",
    },
    collectionCentre: {
        title: "Collection centre",
        line: "Donors and volunteers use this to find you while you are open.",
    },
    shelter: {
        title: "Shelter",
        line: "Volunteers use this to find you when they bring items.",
    },
};

// A label, its control and its messages, tied together by one id.
function TextField({ name, label, hint, error, className, ...input }) {
    return (
        <Field
            label={label}
            htmlFor={name}
            hint={hint}
            error={error}
            className={className}
        >
            <input
                id={name}
                name={name}
                className={control + " read-only:border-rule read-only:bg-fog read-only:text-slate"}
                {...input}
            />
        </Field>
    );
}

function SelectField({ name, label, error, children, ...select }) {
    return (
        <Field label={label} htmlFor={name} error={error}>
            <select id={name} name={name} className={control} {...select}>
                {children}
            </select>
        </Field>
    );
}

const group = "grid gap-5 sm:grid-cols-2";

function buildProfile(role, fields) {
    const profile = {
        phone: fields.phone.trim(),
        address: fields.address.trim(),
        city: fields.city.trim(),
        pincode: fields.pincode.trim()
    };

    if (!/^[6-9]\d{9}$/.test(profile.phone)) throw new Error("Enter a valid 10-digit mobile number.");
    if (!/^[1-9]\d{5}$/.test(profile.pincode)) throw new Error("Enter a valid 6-digit pincode.");
    if (profile.address.length < 5 || profile.address.length > 300) {
        throw new Error("Enter an address with 5 to 300 characters.");
    }
    if (profile.city.length < 2 || profile.city.length > 100) {
        throw new Error("Enter a city with 2 to 100 characters.");
    }

    if (role === "volunteer") {
        if (!fields.vehicleType || !fields.availability) {
            throw new Error("Select your vehicle and availability.");
        }
        profile.vehicleType = fields.vehicleType;
        profile.availability = fields.availability;
    }

    if (role === "collectionCentre") {
        profile.centreName = fields.centreName.trim();
        if (profile.centreName.length < 2 || profile.centreName.length > 150) {
            throw new Error("Enter a centre name with 2 to 150 characters.");
        }
        if (!fields.openingTime || !fields.closingTime || fields.openingTime === fields.closingTime) {
            throw new Error("Choose different opening and closing times.");
        }
        profile.openingTime = fields.openingTime;
        profile.closingTime = fields.closingTime;
    }

    if (role === "shelter") {
        profile.shelterName = fields.shelterName.trim();
        profile.capacity = Number(fields.capacity);
        if (profile.shelterName.length < 2 || profile.shelterName.length > 150) {
            throw new Error("Enter a shelter name with 2 to 150 characters.");
        }
        if (!Number.isSafeInteger(profile.capacity) || profile.capacity < 1) {
            throw new Error("Enter a positive whole number for capacity.");
        }
    }

    if (role === "collectionCentre" || role === "shelter") {
        profile.mapsLink = fields.mapsLink.trim();
        const url = URL.canParse(profile.mapsLink) ? new URL(profile.mapsLink) : null;
        if (!url || url.protocol !== "https:" || url.username || url.password || url.port ||
            profile.mapsLink.length > 2048 || !(
                url.hostname === "maps.google.com" ||
                (url.hostname === "maps.app.goo.gl" && url.pathname.length > 1) ||
                (["google.com", "www.google.com"].includes(url.hostname) &&
                    /^\/maps(\/|$)/.test(url.pathname))
            )) {
            throw new Error("Paste a valid HTTPS Google Maps location link.");
        }
    }

    return profile;
}

const CompleteProfile = () => {
    const { user, completeProfile, logout, fetchUser } = useAuth();

    // ProtectedRoute handles session loading, missing roles and dashboard redirects.
    if (!user || !Object.hasOwn(roleConfig, user.role)) {
        return <Navigate to="/select-role" replace />;
    }

    return (
        <ProfileForm
            key={JSON.stringify([user.userId, user.email, user.role])}
            user={user}
            completeProfile={completeProfile}
            logout={logout}
            fetchUser={fetchUser}
        />
    );
};

function ProfileForm({ user, completeProfile, logout, fetchUser }) {
    const role = user.role;
    const config = roleConfig[role];
    const [loading, setLoading] = useState(false);
    const submitting = useRef(false);

    const [formData, setFormData] = useState({
        phone: "", address: "", city: "", pincode: "",
        vehicleType: "", availability: "",
        centreName: "", openingTime: "", closingTime: "",
        shelterName: "", capacity: "", mapsLink: ""
    });

    const handleChange = (event) => {
        const { name, value } = event.target;
        const next = ["phone", "pincode"].includes(name) ? value.replace(/\D/g, "") : value;
        setFormData((prev) => ({ ...prev, [name]: next }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (submitting.current) return;

        let payload;
        try {
            payload = buildProfile(role, formData);
        } catch (error) {
            toast.error(error.message);
            return;
        }

        submitting.current = true;
        setLoading(true);
        try {
            const data = await completeProfile(payload);
            if (data?.success && data.isProfileComplete) {
                toast.success(data.message || "Profile completed successfully!");
            } else {
                toast.error(data?.message || "Could not confirm your profile status.");
                await fetchUser();
            }
        } catch (error) {
            const status = error.response?.status;
            if (status === 401) {
                logout();
                toast.error("Session expired. Please sign in again.");
            } else if (status === 409) {
                toast.error("Account details changed. Refreshing your profile.");
                await fetchUser();
            } else {
                toast.error(error.response?.data?.message || "Could not save your profile. Please try again.");
            }
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    };

    // The value, handler and required flag every editable field shares.
    const bind = (name) => ({
        name,
        value: formData[name],
        onChange: handleChange,
        required: true,
    });

    return (
        <div className="min-h-dvh bg-fog text-ink">
            <div className="bg-night">
                <SimpleBar className="max-w-3xl">
                    <p className="min-w-0 truncate text-sm">
                        {user.name}, {config.title.toLowerCase()}
                    </p>
                </SimpleBar>
            </div>
            <PageHeader
                scene={role}
                width="max-w-3xl px-5 sm:px-8"
                title="Complete your profile"
                description={`${config.line} Every field is needed.`}
                before={
                    <Steps
                        steps={["Choose your role", "Log in", "Complete your profile"]}
                        current={3}
                    />
                }
            />

            <main className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
                <Panel as="form" className="space-y-8" onSubmit={handleSubmit}>
                    <section className="space-y-5">
                        <h2 className="text-xl">About you</h2>
                        <div className={group}>
                            <TextField
                                name="name"
                                label="Full name"
                                type="text"
                                value={user.name || ""}
                                readOnly
                            />
                            <TextField
                                name="email"
                                label="Email address"
                                type="email"
                                value={user.email || ""}
                                readOnly
                            />
                            <TextField
                                {...bind("phone")}
                                label="Mobile number"
                                hint="10 digits, without +91."
                                error="Enter a 10-digit mobile number that starts with 6, 7, 8 or 9."
                                type="tel"
                                maxLength={10}
                                pattern="[6-9][0-9]{9}"
                                inputMode="numeric"
                            />
                        </div>
                    </section>

                    {role === "volunteer" && (
                        <section className="space-y-5">
                            <h2 className="text-xl">How you help</h2>
                            <div className={group}>
                                <SelectField
                                    {...bind("vehicleType")}
                                    label="Vehicle"
                                    error="Choose how you travel."
                                >
                                    <option value="">Select vehicle</option>
                                    <option value="walking">On foot</option>
                                    <option value="bicycle">Bicycle</option>
                                    <option value="bike">Bike or scooter</option>
                                    <option value="car">Car</option>
                                    <option value="van">Van</option>
                                    <option value="truck">Truck</option>
                                </SelectField>
                                <SelectField
                                    {...bind("availability")}
                                    label="Availability"
                                    error="Choose when you can help."
                                >
                                    <option value="">Select availability</option>
                                    <option value="weekdays">Weekdays</option>
                                    <option value="weekends">Weekends</option>
                                    <option value="everyday">Every day</option>
                                    <option value="flexible">Flexible</option>
                                </SelectField>
                            </div>
                        </section>
                    )}

                    {role === "collectionCentre" && (
                        <section className="space-y-5">
                            <h2 className="text-xl">Your collection centre</h2>
                            <div className={group}>
                                <TextField
                                    {...bind("centreName")}
                                    label="Collection centre name"
                                    error="Enter the name people know the centre by."
                                    type="text"
                                    className="sm:col-span-2"
                                />
                                <TextField
                                    {...bind("openingTime")}
                                    label="Opening time"
                                    error="Choose an opening time."
                                    type="time"
                                />
                                <TextField
                                    {...bind("closingTime")}
                                    label="Closing time"
                                    error="Choose a closing time."
                                    type="time"
                                />
                            </div>
                        </section>
                    )}

                    {role === "shelter" && (
                        <section className="space-y-5">
                            <h2 className="text-xl">Your shelter</h2>
                            <div className={group}>
                                <TextField
                                    {...bind("shelterName")}
                                    label="Shelter name"
                                    error="Enter the name people know the shelter by."
                                    type="text"
                                />
                                <TextField
                                    {...bind("capacity")}
                                    label="Accommodation capacity"
                                    hint="How many people can stay the night."
                                    error="Enter a whole number, 1 or more."
                                    type="number"
                                    min={1}
                                />
                            </div>
                        </section>
                    )}

                    <section className="space-y-5">
                        <h2 className="text-xl">Where to find you</h2>
                        <div className={group}>
                            <Field
                                label="Full address"
                                htmlFor="address"
                                error="Enter your address, at least 5 characters."
                                className="sm:col-span-2"
                            >
                                <textarea
                                    {...bind("address")}
                                    id="address"
                                    placeholder="House number, street, locality"
                                    rows={3}
                                    className={control + " resize-none"}
                                />
                            </Field>
                            <TextField
                                {...bind("city")}
                                label="City"
                                error="Enter your city."
                                type="text"
                            />
                            <TextField
                                {...bind("pincode")}
                                label="PIN code"
                                hint="6 digits."
                                error="Enter a 6-digit PIN code that does not start with 0."
                                type="text"
                                maxLength={6}
                                pattern="[1-9][0-9]{5}"
                                inputMode="numeric"
                            />
                            {(role === "collectionCentre" || role === "shelter") && (
                                <TextField
                                    {...bind("mapsLink")}
                                    label="Google Maps link"
                                    hint="Open Google Maps, choose your location, then copy the share link."
                                    error="Paste the full link, starting with https://."
                                    type="url"
                                    className="sm:col-span-2"
                                />
                            )}
                        </div>
                    </section>

                    <Button
                        type="submit"
                        loading={loading}
                        loadingLabel="Saving profile…"
                        className="w-full sm:w-auto"
                    >
                        Complete profile
                    </Button>
                </Panel>
            </main>
        </div>
    );
}

export default CompleteProfile;
