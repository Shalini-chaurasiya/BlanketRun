import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Phone,
    MapPin,
    Truck,
    Package,
    Building2,
    Home,
    Hash,
    Clock,
    Users,
    ArrowRight,
    Layers,
    LogOut
} from "lucide-react";

import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext.jsx";

const ROLE_NAMES = {
    donor: "Donor",
    volunteer: "Volunteer",
    collectionCentre: "Collection Centre",
    shelter: "Shelter"
};

const ROLE_INTROS = {
    donor: "Tell us where you are so we can show you the nearest collection centres.",
    volunteer: "Tell us how much you can carry so we can match you with the right pickups.",
    collectionCentre: "Tell volunteers and donors where to find you and when you're open.",
    shelter: "Tell volunteers where to deliver and how many people you look after."
};

const DASHBOARD_ROUTES = {
    donor: "/donor/dashboard",
    volunteer: "/volunteer/dashboard",
    collectionCentre: "/centre/dashboard",
    shelter: "/shelter/dashboard"
};

const VEHICLE_TYPES = ["Bike", "Scooter", "Car", "Auto", "Van", "Truck"];

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Same limits the backend checks in userController.completeProfile
const MAX_TEXT = 300;

const isText = (value) =>
    value.trim().length > 0 && value.trim().length <= MAX_TEXT;

const isPositiveInt = (value) =>
    /^\d+$/.test(value.trim()) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0;

// Returns { fieldName: "error message" } for every invalid field of this role
const validate = (role, form) => {
    const errors = {};

    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
        errors.phone = "Enter a 10-digit mobile number starting with 6–9";
    }

    if (!isText(form.city)) {
        errors.city = "City is required";
    }

    if (role === "volunteer") {
        if (!isText(form.vehicleType)) {
            errors.vehicleType = "Choose a vehicle type";
        }

        if (!isPositiveInt(form.carryingCapacity)) {
            errors.carryingCapacity = "Enter how many items you can carry (1 or more)";
        }
    }

    if (role === "collectionCentre" || role === "shelter") {
        if (!isText(form.organisationName)) {
            errors.organisationName = "Organisation name is required";
        }

        if (!isText(form.address)) {
            errors.address = "Address is required";
        }

        if (!/^[1-9]\d{5}$/.test(form.pincode.trim())) {
            errors.pincode = "Enter a valid 6-digit PIN code";
        }
    }

    if (role === "collectionCentre") {
        if (!TIME_REGEX.test(form.openingTime)) {
            errors.openingTime = "Choose an opening time";
        }

        if (!TIME_REGEX.test(form.closingTime)) {
            errors.closingTime = "Choose a closing time";
        }
    }

    if (role === "shelter" && !isPositiveInt(form.shelterCapacity)) {
        errors.shelterCapacity = "Enter how many people you can house (1 or more)";
    }

    return errors;
};

// Only send the fields this role uses
const buildPayload = (role, form) => {
    const payload = {
        phone: form.phone.trim(),
        city: form.city.trim()
    };

    if (role === "volunteer") {
        payload.vehicleType = form.vehicleType.trim();
        payload.carryingCapacity = Number(form.carryingCapacity);
    }

    if (role === "collectionCentre" || role === "shelter") {
        payload.organisationName = form.organisationName.trim();
        payload.address = form.address.trim();
        payload.pincode = form.pincode.trim();
    }

    if (role === "collectionCentre") {
        payload.openingTime = form.openingTime;
        payload.closingTime = form.closingTime;
    }

    if (role === "shelter") {
        payload.shelterCapacity = Number(form.shelterCapacity);
    }

    return payload;
};

const inputClass = (hasError) =>
    `w-full border rounded-xl pl-12 pr-4 py-3.5 outline-none focus:ring-2 transition ${
        hasError
            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
            : "border-gray-300 focus:border-primary focus:ring-emerald-100"
    }`;

const Field = ({ id, label, icon: Icon, error, touched, children }) => (
    <div>
        <label
            htmlFor={id}
            className="block text-sm font-semibold mb-2"
        >
            {label}
        </label>

        <div className="relative">
            <Icon
                size={20}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />

            {children}
        </div>

        {touched && error && (
            <p
                id={`${id}-error`}
                className="text-sm text-red-600 mt-1.5"
            >
                {error}
            </p>
        )}
    </div>
);

const CompleteProfile = () => {

    const navigate = useNavigate();

    const { user, completeProfile, logout } = useAuth();

    const role = user?.role;

    const [form, setForm] = useState({
        phone: "",
        city: "",
        vehicleType: "",
        carryingCapacity: "",
        organisationName: "",
        address: "",
        pincode: "",
        openingTime: "",
        closingTime: "",
        shelterCapacity: ""
    });

    // Show a field's error only after the user has left it or tried to submit
    const [touched, setTouched] = useState({});
    const [loading, setLoading] = useState(false);

    const errors = validate(role, form);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleBlur = (e) => {
        setTouched({
            ...touched,
            [e.target.name]: true
        });
    };

    const fieldProps = (name) => ({
        id: name,
        name,
        value: form[name],
        onChange: handleChange,
        onBlur: handleBlur,
        "aria-invalid": Boolean(touched[name] && errors[name]),
        "aria-describedby": touched[name] && errors[name]
            ? `${name}-error`
            : undefined,
        className: inputClass(touched[name] && errors[name])
    });

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (Object.keys(errors).length > 0) {
            // Reveal every error at once
            setTouched(
                Object.fromEntries(Object.keys(form).map((key) => [key, true]))
            );
            return toast.error("Please fix the highlighted fields");
        }

        try {
            setLoading(true);

            await completeProfile(buildPayload(role, form));

            toast.success("Profile completed!");

            navigate(DASHBOARD_ROUTES[role] || "/", { replace: true });

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Could not save your profile"
            );

        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/", { replace: true });
    };

    const isOrganisation = role === "collectionCentre" || role === "shelter";

    return (
        <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-10">

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-2xl bg-white rounded-3xl shadow-xl p-6 sm:p-12"
            >

                <div className="flex items-center justify-between mb-8">

                    <Link
                        to="/"
                        className="flex items-center gap-2 text-primary"
                    >
                        <Layers size={28} />
                        <span className="text-xl font-bold">Blanket Run</span>
                    </Link>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary"
                    >
                        <LogOut size={16} />
                        Log out
                    </button>

                </div>

                <span className="inline-block bg-sage text-primary text-sm font-semibold px-3 py-1 rounded-full mb-4">
                    {ROLE_NAMES[role] || "Your"} profile
                </span>

                <h1 className="text-3xl sm:text-4xl font-bold text-primary mb-3">
                    Complete your profile
                </h1>

                <p className="text-gray-500 mb-8">
                    {user?.name ? `Hi ${user.name}! ` : ""}
                    {ROLE_INTROS[role] || "A few details and you're ready to go."}
                </p>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-6"
                >

                    {/* ============ Common fields ============ */}

                    <div className="grid sm:grid-cols-2 gap-6">

                        <Field
                            id="phone"
                            label="Mobile number"
                            icon={Phone}
                            error={errors.phone}
                            touched={touched.phone}
                        >
                            <input
                                {...fieldProps("phone")}
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                placeholder="9876543210"
                                autoComplete="tel-national"
                            />
                        </Field>

                        <Field
                            id="city"
                            label="City"
                            icon={MapPin}
                            error={errors.city}
                            touched={touched.city}
                        >
                            <input
                                {...fieldProps("city")}
                                type="text"
                                maxLength={MAX_TEXT}
                                placeholder="e.g. Delhi"
                                autoComplete="address-level2"
                            />
                        </Field>

                    </div>

                    {/* ============ Volunteer ============ */}

                    {role === "volunteer" && (
                        <div className="grid sm:grid-cols-2 gap-6">

                            <Field
                                id="vehicleType"
                                label="Vehicle type"
                                icon={Truck}
                                error={errors.vehicleType}
                                touched={touched.vehicleType}
                            >
                                <select
                                    {...fieldProps("vehicleType")}
                                    className={`${inputClass(touched.vehicleType && errors.vehicleType)} bg-white appearance-none`}
                                >
                                    <option value="">Select vehicle</option>
                                    {VEHICLE_TYPES.map((type) => (
                                        <option key={type} value={type}>
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </Field>

                            <Field
                                id="carryingCapacity"
                                label="Items you can carry"
                                icon={Package}
                                error={errors.carryingCapacity}
                                touched={touched.carryingCapacity}
                            >
                                <input
                                    {...fieldProps("carryingCapacity")}
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    step={1}
                                    placeholder="e.g. 30"
                                />
                            </Field>

                        </div>
                    )}

                    {/* ============ Centre and shelter ============ */}

                    {isOrganisation && (
                        <>
                            <Field
                                id="organisationName"
                                label={role === "shelter" ? "Shelter name" : "Centre name"}
                                icon={Building2}
                                error={errors.organisationName}
                                touched={touched.organisationName}
                            >
                                <input
                                    {...fieldProps("organisationName")}
                                    type="text"
                                    maxLength={MAX_TEXT}
                                    placeholder={role === "shelter" ? "e.g. Hope Night Shelter" : "e.g. Lajpat Nagar Collection Point"}
                                    autoComplete="organization"
                                />
                            </Field>

                            <Field
                                id="address"
                                label="Address"
                                icon={Home}
                                error={errors.address}
                                touched={touched.address}
                            >
                                <input
                                    {...fieldProps("address")}
                                    type="text"
                                    maxLength={MAX_TEXT}
                                    placeholder="Street, area, landmark"
                                    autoComplete="street-address"
                                />
                            </Field>

                            <Field
                                id="pincode"
                                label="PIN code"
                                icon={Hash}
                                error={errors.pincode}
                                touched={touched.pincode}
                            >
                                <input
                                    {...fieldProps("pincode")}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    placeholder="110024"
                                    autoComplete="postal-code"
                                />
                            </Field>
                        </>
                    )}

                    {/* ============ Collection centre ============ */}

                    {role === "collectionCentre" && (
                        <div className="grid sm:grid-cols-2 gap-6">

                            <Field
                                id="openingTime"
                                label="Opens at"
                                icon={Clock}
                                error={errors.openingTime}
                                touched={touched.openingTime}
                            >
                                <input
                                    {...fieldProps("openingTime")}
                                    type="time"
                                />
                            </Field>

                            <Field
                                id="closingTime"
                                label="Closes at"
                                icon={Clock}
                                error={errors.closingTime}
                                touched={touched.closingTime}
                            >
                                <input
                                    {...fieldProps("closingTime")}
                                    type="time"
                                />
                            </Field>

                        </div>
                    )}

                    {/* ============ Shelter ============ */}

                    {role === "shelter" && (
                        <Field
                            id="shelterCapacity"
                            label="People you can house"
                            icon={Users}
                            error={errors.shelterCapacity}
                            touched={touched.shelterCapacity}
                        >
                            <input
                                {...fieldProps("shelterCapacity")}
                                type="number"
                                inputMode="numeric"
                                min={1}
                                step={1}
                                placeholder="e.g. 50"
                            />
                        </Field>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                Save and continue
                                <ArrowRight size={20} />
                            </>
                        )}
                    </button>

                </form>

            </motion.div>

        </div>
    );
};

export default CompleteProfile;
