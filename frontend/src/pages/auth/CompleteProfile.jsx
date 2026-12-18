import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import { Link, Navigate } from "react-router-dom";

import {
    Layers,
    User,
    Mail,
    Phone,
    MapPin,
    Building2,
    Hash,
    Truck,
    Clock,
    HeartHandshake,
    Package,
    House,
    Users,
    Navigation,
    ArrowRight,
    Check,
    ShieldCheck,
    HandHeart,
    CalendarDays,
    Sparkles
} from "lucide-react";

const roleConfig = {
    donor: {
        title: "Donor",
        heading: "Give warmth. Spread kindness.",
        description:
            "Your small contribution can make someone's winter a little warmer.",
        icon: HandHeart,
        features: [
            "Donate blankets and winter essentials",
            "Support shelters through online donations",
            "Track your donation history"
        ]
    },

    volunteer: {
        title: "Volunteer",
        heading: "Be the reason someone smiles.",
        description:
            "Connect generous donors with people who need warmth the most.",
        icon: Truck,
        features: [
            "Discover nearby pickup opportunities",
            "Deliver winter essentials to shelters",
            "Track your volunteering activities"
        ]
    },

    collectionCentre: {
        title: "Collection Centre",
        heading: "Collect kindness. Deliver warmth.",
        description:
            "Manage donations and ensure every winter essential reaches the right destination.",
        icon: Package,
        features: [
            "Manage donated inventory",
            "Coordinate volunteer pickups",
            "Track available and reserved stock"
        ]
    },

    shelter: {
        title: "Shelter",
        heading: "A warmer winter starts here.",
        description:
            "Share your requirements and receive support from your community.",
        icon: House,
        features: [
            "Request winter essentials",
            "Track incoming deliveries",
            "Manage changing requirements"
        ]
    }
};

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
    const RoleIcon = config.icon;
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

    const inputClass =
        "w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 bg-white text-gray-800 placeholder:text-gray-400 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition duration-200 text-sm";

    const labelClass =
        "block text-sm font-semibold text-gray-700 mb-2";

    const iconClass =
        "absolute left-4 top-1/2 -translate-y-1/2 text-gray-400";

    return (
        <div className="min-h-screen bg-cream">
            {/* ================= NAVBAR ================= */}
            <header className="bg-white border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-5 lg:px-10 h-20 flex items-center justify-between">
                    <Link
                        to="/"
                        className="flex items-center gap-3 text-primary"
                    >
                        <Layers size={34} />
                        <span className="text-xl sm:text-2xl font-bold">
                            Blanket Run
                        </span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:block text-right">
                            <p className="text-sm font-semibold text-gray-800">
                                {user.name}
                            </p>
                            <p className="text-xs text-gray-500">
                                {config.title}
                            </p>
                        </div>
                        <div className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center font-bold text-lg">
                            {user.name?.charAt(0).toUpperCase() || "U"}
                        </div>
                    </div>
                </div>
            </header>
            {/* ================= PROGRESS BAR ================= */}
            <div className="max-w-3xl mx-auto px-5 pt-10 pb-8">
                <div className="flex items-center justify-center">
                    {[
                        "Choose Role",
                        "Authentication",
                        "Complete Profile"
                    ].map((step, index) => (
                        <div
                            key={step}
                            className="flex items-center flex-1 last:flex-none"
                        >
                            <div className="flex flex-col items-center gap-2">
                                <div
                                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                                        index < 2
                                            ? "bg-primary text-white"
                                            : "bg-amber-400 text-primary ring-4 ring-amber-100"
                                    }`}
                                >
                                    {index < 2 ? (
                                        <Check size={20} />
                                    ) : (
                                        "3"
                                    )}
                                </div>
                                <span className="text-[10px] sm:text-sm font-medium text-primary whitespace-nowrap">
                                    {step}
                                </span>
                            </div>
                            {index !== 2 && (
                                <div className="flex-1 h-0.5 bg-primary mx-2 sm:mx-5 mb-6" />
                            )}
                        </div>

                    ))}
                </div>
            </div>
            {/* ================= MAIN CONTAINER ================= */}
            <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
                <div className="grid lg:grid-cols-5 bg-white rounded-3xl shadow-xl overflow-hidden">
                    {/* ================= LEFT SECTION ================= */}
                    <div className="lg:col-span-2 bg-primary text-white p-8 sm:p-10 lg:p-12 relative overflow-hidden flex flex-col justify-between">
                        {/* Background decoration */}
                        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/5" />
                        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-white/5" />
                        <div className="relative z-10">
                            {/* Role badge */}
                            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 mb-8">
                                <Sparkles
                                    size={16}
                                    className="text-amber-300"
                                />
                                <span className="text-sm font-medium">
                                    {config.title}
                                </span>
                            </div>
                            {/* Role Icon */}
                            <div className="w-24 h-24 rounded-3xl bg-white/10 border border-white/15 flex items-center justify-center mb-8">
                                <RoleIcon
                                    size={48}
                                    strokeWidth={1.5}
                                    className="text-amber-300"
                                />
                            </div>
                            <h1 className="text-3xl lg:text-4xl font-bold leading-tight mb-5">
                                {config.heading}
                            </h1>
                            <p className="text-white/75 leading-7 mb-9">
                                {config.description}
                            </p>
                            {/* Features */}
                            <div className="space-y-5">
                                {config.features.map((feature) => (
                                    <div
                                        key={feature}
                                        className="flex items-start gap-3"
                                    >
                                        <div className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                                            <Check
                                                size={14}
                                                className="text-amber-300"
                                            />
                                        </div>
                                        <p className="text-sm text-white/90 leading-6">
                                            {feature}
                                        </p>
                                    </div>

                                ))}
                            </div>
                        </div>
                        {/* Bottom message */}
                        <div className="relative z-10 mt-12 pt-7 border-t border-white/20">
                            <div className="flex items-center gap-3">
                                <HeartHandshake
                                    size={26}
                                    className="text-amber-300"
                                />
                                <p className="text-sm text-white/80">
                                    Together, we can make winter warmer.
                                </p>
                            </div>
                        </div>
                    </div>
                    {/* ================= RIGHT SECTION ================= */}
                    <div className="lg:col-span-3 p-6 sm:p-10 lg:p-12">
                        <div className="mb-8">
                            <p className="text-primary font-semibold text-sm mb-2 uppercase tracking-wider">
                                Step 3 of 3
                            </p>
                            <h2 className="text-3xl font-bold text-primary mb-3">
                                Complete Your Profile
                            </h2>
                            <p className="text-gray-500 text-sm leading-6">
                                Just a few more details to get started with
                                your {config.title.toLowerCase()} dashboard.
                            </p>
                        </div>
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-6"
                        >
                            {/* ================= PERSONAL DETAILS ================= */}
                            <div>
                                <div className="flex items-center gap-2 mb-5">
                                    <User
                                        size={20}
                                        className="text-primary"
                                    />
                                    <h3 className="font-bold text-lg text-primary">
                                        Personal Information
                                    </h3>
                                </div>
                                <div className="space-y-5">
                                    {/* Name */}
                                    <div>
                                        <label
                                            htmlFor="name"
                                            className={labelClass}
                                        >
                                            Full Name
                                        </label>
                                        <div className="relative">
                                            <User
                                                size={18}
                                                className={iconClass}
                                            />
                                            <input
                                                id="name"
                                                type="text"
                                                name="name"
                                                value={user.name || ""}
                                                readOnly
                                                className={`${inputClass} bg-gray-50! cursor-not-allowed`}
                                            />
                                        </div>
                                    </div>
                                    {/* Email */}
                                    <div>
                                        <label
                                            htmlFor="email"
                                            className={labelClass}
                                        >
                                            Email Address
                                        </label>
                                        <div className="relative">
                                            <Mail
                                                size={18}
                                                className={iconClass}
                                            />
                                            <input
                                                id="email"
                                                type="email"
                                                name="email"
                                                value={user.email || ""}
                                                readOnly
                                                className={`${inputClass} bg-gray-50! cursor-not-allowed`}
                                            />
                                        </div>
                                    </div>
                                    {/* Phone */}
                                    <div>
                                        <label
                                            htmlFor="phone"
                                            className={labelClass}
                                        >
                                            Phone Number *
                                        </label>
                                        <div className="relative">
                                            <Phone
                                                size={18}
                                                className={iconClass}
                                            />
                                            <input
                                                id="phone"
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleChange}
                                                placeholder="Enter 10-digit mobile number"
                                                maxLength={10}
                                                pattern="[6-9][0-9]{9}"
                                                inputMode="numeric"
                                                required
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <hr className="border-gray-100" />
                            {/* ================= ADDRESS DETAILS ================= */}
                            <div>
                                <div className="flex items-center gap-2 mb-5">
                                    <MapPin
                                        size={20}
                                        className="text-primary"
                                    />
                                    <h3 className="font-bold text-lg text-primary">
                                        Location Details
                                    </h3>
                                </div>
                                <div className="space-y-5">
                                    {/* Address */}
                                    <div>
                                        <label
                                            htmlFor="address"
                                            className={labelClass}
                                        >
                                            Full Address *
                                        </label>
                                        <div className="relative">
                                            <MapPin
                                                size={18}
                                                className="absolute left-4 top-4 text-gray-400"
                                            />
                                            <textarea
                                                id="address"
                                                name="address"
                                                value={formData.address}
                                                onChange={handleChange}
                                                placeholder="House number, street, locality"
                                                rows={3}
                                                required
                                                className={`${inputClass} resize-none`}
                                            />
                                        </div>
                                    </div>
                                    {/* City and Pincode */}
                                    <div className="grid sm:grid-cols-2 gap-5">
                                        <div>
                                            <label
                                                htmlFor="city"
                                                className={labelClass}
                                            >
                                                City *
                                            </label>
                                            <div className="relative">
                                                <Building2
                                                    size={18}
                                                    className={iconClass}
                                                />
                                                <input
                                                    id="city"
                                                    type="text"
                                                    name="city"
                                                    value={formData.city}
                                                    onChange={handleChange}
                                                    placeholder="Enter city"
                                                    required
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="pincode"
                                                className={labelClass}
                                            >
                                                Pincode *
                                            </label>
                                            <div className="relative">
                                                <Hash
                                                    size={18}
                                                    className={iconClass}
                                                />
                                                <input
                                                    id="pincode"
                                                    type="text"
                                                    name="pincode"
                                                    value={formData.pincode}
                                                    onChange={handleChange}
                                                    placeholder="6-digit pincode"
                                                    maxLength={6}
                                                    pattern="[1-9][0-9]{5}"
                                                    inputMode="numeric"
                                                    required
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            {/* ================= VOLUNTEER DETAILS ================= */}
                            {role === "volunteer" && (
                                <>
                                    <hr className="border-gray-100" />
                                    <div>
                                        <div className="flex items-center gap-2 mb-5">
                                            <Truck
                                                size={20}
                                                className="text-primary"
                                            />
                                            <h3 className="font-bold text-lg text-primary">
                                                Volunteer Details
                                            </h3>
                                        </div>
                                        <div className="grid sm:grid-cols-2 gap-5">
                                            <div>
                                                <label
                                                    htmlFor="vehicleType"
                                                    className={labelClass}
                                                >
                                                    Vehicle Type *
                                                </label>
                                                <div className="relative">
                                                    <Truck
                                                        size={18}
                                                        className={`${iconClass} pointer-events-none`}
                                                    />
                                                    <select
                                                        id="vehicleType"
                                                        name="vehicleType"
                                                        value={formData.vehicleType}
                                                        onChange={handleChange}
                                                        required
                                                        className={inputClass}
                                                    >
                                                        <option value="">
                                                            Select vehicle
                                                        </option>
                                                        <option value="walking">
                                                            On Foot
                                                        </option>
                                                        <option value="bicycle">
                                                            Bicycle
                                                        </option>
                                                        <option value="bike">
                                                            Bike / Scooter
                                                        </option>
                                                        <option value="car">
                                                            Car
                                                        </option>
                                                        <option value="van">
                                                            Van
                                                        </option>
                                                        <option value="truck">
                                                            Truck
                                                        </option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div>
                                                <label
                                                    htmlFor="availability"
                                                    className={labelClass}
                                                >
                                                    Availability *
                                                </label>
                                                <div className="relative">
                                                    <CalendarDays
                                                        size={18}
                                                        className={`${iconClass} pointer-events-none`}
                                                    />
                                                    <select
                                                        id="availability"
                                                        name="availability"
                                                        value={formData.availability}
                                                        onChange={handleChange}
                                                        required
                                                        className={inputClass}
                                                    >
                                                        <option value="">
                                                            Select availability
                                                        </option>
                                                        <option value="weekdays">
                                                            Weekdays
                                                        </option>
                                                        <option value="weekends">
                                                            Weekends
                                                        </option>
                                                        <option value="everyday">
                                                            Every Day
                                                        </option>
                                                        <option value="flexible">
                                                            Flexible
                                                        </option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>

                            )}
                            {/* ================= COLLECTION CENTRE ================= */}
                            {role === "collectionCentre" && (
                                <>
                                    <hr className="border-gray-100" />
                                    <div>
                                        <div className="flex items-center gap-2 mb-5">
                                            <Package
                                                size={20}
                                                className="text-primary"
                                            />
                                            <h3 className="font-bold text-lg text-primary">
                                                Collection Centre Details
                                            </h3>
                                        </div>
                                        <div className="space-y-5">
                                            <div>
                                                <label
                                                    htmlFor="centreName"
                                                    className={labelClass}
                                                >
                                                    Collection Centre Name *
                                                </label>
                                                <div className="relative">
                                                    <Building2
                                                        size={18}
                                                        className={iconClass}
                                                    />
                                                    <input
                                                        id="centreName"
                                                        type="text"
                                                        name="centreName"
                                                        value={formData.centreName}
                                                        onChange={handleChange}
                                                        placeholder="Enter collection centre name"
                                                        required
                                                        className={inputClass}
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid sm:grid-cols-2 gap-5">
                                                <div>
                                                    <label
                                                        htmlFor="openingTime"
                                                        className={labelClass}
                                                    >
                                                        Opening Time *
                                                    </label>
                                                    <div className="relative">
                                                        <Clock
                                                            size={18}
                                                            className={iconClass}
                                                        />
                                                        <input
                                                            id="openingTime"
                                                            type="time"
                                                            name="openingTime"
                                                            value={formData.openingTime}
                                                            onChange={handleChange}
                                                            required
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label
                                                        htmlFor="closingTime"
                                                        className={labelClass}
                                                    >
                                                        Closing Time *
                                                    </label>
                                                    <div className="relative">
                                                        <Clock
                                                            size={18}
                                                            className={iconClass}
                                                        />
                                                        <input
                                                            id="closingTime"
                                                            type="time"
                                                            name="closingTime"
                                                            value={formData.closingTime}
                                                            onChange={handleChange}
                                                            required
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>

                            )}
                            {/* ================= SHELTER DETAILS ================= */}
                            {role === "shelter" && (
                                <>
                                    <hr className="border-gray-100" />
                                    <div>
                                        <div className="flex items-center gap-2 mb-5">
                                            <House
                                                size={20}
                                                className="text-primary"
                                            />
                                            <h3 className="font-bold text-lg text-primary">
                                                Shelter Details
                                            </h3>
                                        </div>
                                        <div className="space-y-5">
                                            <div>
                                                <label
                                                    htmlFor="shelterName"
                                                    className={labelClass}
                                                >
                                                    Shelter Name *
                                                </label>
                                                <div className="relative">
                                                    <House
                                                        size={18}
                                                        className={iconClass}
                                                    />
                                                    <input
                                                        id="shelterName"
                                                        type="text"
                                                        name="shelterName"
                                                        value={formData.shelterName}
                                                        onChange={handleChange}
                                                        placeholder="Enter shelter name"
                                                        required
                                                        className={inputClass}
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label
                                                    htmlFor="capacity"
                                                    className={labelClass}
                                                >
                                                    Accommodation Capacity *
                                                </label>
                                                <div className="relative">
                                                    <Users
                                                        size={18}
                                                        className={iconClass}
                                                    />
                                                    <input
                                                        id="capacity"
                                                        type="number"
                                                        name="capacity"
                                                        value={formData.capacity}
                                                        onChange={handleChange}
                                                        placeholder="Number of people accommodated"
                                                        min={1}
                                                        required
                                                        className={inputClass}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>

                            )}
                            {/* ================= GOOGLE MAPS ================= */}
                            {(role === "collectionCentre" ||
                                role === "shelter") && (
                                <div>
                                    <label
                                        htmlFor="mapsLink"
                                        className={labelClass}
                                    >
                                        Google Maps Location *
                                    </label>
                                    <div className="relative">
                                        <Navigation
                                            size={18}
                                            className={iconClass}
                                        />
                                        <input
                                            id="mapsLink"
                                            type="url"
                                            name="mapsLink"
                                            value={formData.mapsLink}
                                            onChange={handleChange}
                                            placeholder="Paste Google Maps location link"
                                            required
                                            className={inputClass}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2">
                                        Open Google Maps, select your location
                                        and copy the share link.
                                    </p>
                                </div>

                            )}
                            {/* ================= SUBMIT BUTTON ================= */}
                            <button
                                type="submit"
                                disabled={loading}
                                aria-busy={loading}
                                className="w-full flex items-center justify-center gap-3 bg-primary text-white font-semibold py-4 rounded-xl hover:bg-secondary transition cursor-pointer shadow-md disabled:opacity-60 disabled:cursor-wait"
                            >
                                {loading ? "Saving profile…" : "Complete Profile"}
                                {!loading && <ArrowRight size={20} />}
                            </button>
                            {/* Footer information */}
                            <div className="flex items-start justify-center gap-2">
                                <ShieldCheck
                                    size={18}
                                    className="text-primary shrink-0"
                                />
                                <p className="text-xs text-gray-500 text-center leading-5">
                                    Your profile details help us coordinate
                                    donations and deliveries.
                                </p>
                            </div>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default CompleteProfile;
