import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Heart,
    HandHeart,
    Building2,
    House,
    ArrowRight,
    CheckCircle2,
    Layers,
    Info
} from "lucide-react";

import { motion, useReducedMotion } from "framer-motion";

const RoleSelection = () => {

    const navigate = useNavigate();
    const reduceMotion = useReducedMotion();
    const [selectedRole, setSelectedRole] = useState("");

    const continueToAuth = (path) => {
        if (selectedRole) {
            navigate(`/${path}?role=${encodeURIComponent(selectedRole)}`);
        }
    };

    const roles = [
        {
            id: "donor",
            title: "Donor",
            icon: Heart,
            description:
                "Donate blankets, jackets and winter essentials to people in need.",
            features: [
                "Donate at collection centres",
                "Request home pickup",
                "Track your donations"
            ],
            iconBg: "bg-rose-100",
            iconColor: "text-rose-600"
        },

        {
            id: "volunteer",
            title: "Volunteer",
            icon: HandHeart,
            description:
                "Collect donations and deliver essential supplies to shelters.",
            features: [
                "Claim pickup requests",
                "Deliver winter essentials",
                "Track your contributions"
            ],
            iconBg: "bg-emerald-100",
            iconColor: "text-emerald-700"
        },

        {
            id: "collectionCentre",
            title: "Collection Centre",
            icon: Building2,
            description:
                "Receive donations, manage inventory and coordinate distributions.",
            features: [
                "Verify incoming donations",
                "Manage available stock",
                "Coordinate volunteer pickups"
            ],
            iconBg: "bg-blue-100",
            iconColor: "text-blue-600"
        },

        {
            id: "shelter",
            title: "Shelter",
            icon: House,
            description:
                "Request winter essentials and receive donations for your community.",
            features: [
                "Create donation requests",
                "Track incoming deliveries",
                "Update requirements"
            ],
            iconBg: "bg-amber-100",
            iconColor: "text-amber-600"
        }
    ];


    return (
        <div className="min-h-screen bg-cream">

            {/* ================= NAVBAR ================= */}

            <nav className="bg-primary text-white shadow-md">

                <div className="max-w-7xl mx-auto px-5 lg:px-10 h-20 flex justify-between items-center">

                    <Link
                        to="/"
                        className="flex items-center gap-3"
                    >

                        <Layers size={34} />

                        <span className="text-xl sm:text-2xl font-bold">
                            Blanket Run
                        </span>

                    </Link>

                    <Link
                        to="/"
                        className="border border-white px-4 py-2 rounded-lg hover:bg-white hover:text-primary transition"
                    >
                        Back to Home
                    </Link>

                </div>

            </nav>


            {/* ================= MAIN CONTENT ================= */}

            <main className="max-w-7xl mx-auto px-5 lg:px-10 py-12">


                {/* ================= PROGRESS INDICATOR ================= */}

                <div className="flex items-center justify-center mb-12">

                    <div className="flex items-center">

                        <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold">
                            1
                        </div>

                        <span className="ml-2 text-sm sm:text-base font-semibold text-primary">
                            Select Role
                        </span>

                    </div>

                    <div className="w-12 sm:w-32 h-0.5 bg-gray-300 mx-3 sm:mx-5" />

                    <div className="flex items-center">

                        <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-bold">
                            2
                        </div>

                        <span className="ml-2 text-sm sm:text-base text-gray-500">
                            Login or Register
                        </span>

                    </div>

                </div>


                {/* ================= HEADING ================= */}

                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.5 }}
                    className="text-center mb-12"
                >

                    <p className="text-secondary font-semibold mb-3 text-lg">
                        First, choose how you would like to participate.
                    </p>

                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mb-5">

                        How Would You Like to Help?

                    </h1>

                    <p className="text-gray-600 text-base sm:text-lg max-w-2xl mx-auto leading-7">

                        Choose your role to get started with Blanket Run.
                        Together, we can make this winter warmer for everyone.

                    </p>

                </motion.div>


                {/* ================= ROLE CARDS ================= */}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

                    {roles.map((role, index) => {

                        const Icon = role.icon;

                        const isSelected = selectedRole === role.id;

                        return (

                            <motion.button
                                key={role.id}
                                type="button"
                                aria-pressed={isSelected}
                                initial={reduceMotion ? false : { opacity: 0, y: 25 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: reduceMotion ? 0 : 0.4,
                                    delay: reduceMotion ? 0 : index * 0.08
                                }}
                                whileHover={reduceMotion ? {} : { y: -6 }}
                                whileTap={reduceMotion ? {} : { scale: 0.98 }}
                                onClick={() => setSelectedRole(role.id)}
                                className={`relative text-left rounded-2xl p-6 border-2 transition-colors duration-300 flex flex-col ${
                                    isSelected
                                        ? "border-secondary bg-emerald-50 shadow-lg"
                                        : "border-gray-200 bg-white hover:border-emerald-400 hover:shadow-lg"
                                }`}
                            >

                                {/* Selection Indicator */}

                                <div className="absolute top-5 right-5">

                                    {isSelected ? (

                                        <CheckCircle2
                                            size={26}
                                            className="text-secondary"
                                        />

                                    ) : (

                                        <div className="w-6 h-6 rounded-full border-2 border-gray-300" />

                                    )}

                                </div>


                                {/* Role Icon */}

                                <div
                                    className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 ${role.iconBg}`}
                                >

                                    <Icon
                                        size={32}
                                        className={role.iconColor}
                                    />

                                </div>


                                {/* Role Title */}

                                <h2 className="text-xl font-bold text-primary mb-3">

                                    {role.title}

                                </h2>


                                {/* Role Description */}

                                <p className="text-gray-600 text-sm leading-6 mb-6 flex-1">

                                    {role.description}

                                </p>


                                {/* Divider */}

                                <div className="border-t border-gray-200 mb-5 w-full" />


                                {/* Role Features */}

                                <div className="space-y-3">

                                    {role.features.map((feature) => (

                                        <div
                                            key={feature}
                                            className="flex items-start gap-2"
                                        >

                                            <CheckCircle2
                                                size={16}
                                                className="text-secondary shrink-0 mt-0.5"
                                            />

                                            <span className="text-sm text-gray-600">
                                                {feature}
                                            </span>

                                        </div>

                                    ))}

                                </div>

                            </motion.button>

                        );
                    })}

                </div>


                {/* ================= INFORMATION MESSAGE ================= */}

                <div className="flex items-start justify-center gap-2 mt-10 text-gray-500">

                    <Info
                        size={18}
                        className="shrink-0 mt-0.5"
                    />

                    <p className="text-sm text-center">

                        Your selection will be saved after you sign in.
                        Existing accounts keep their saved role.

                    </p>

                </div>


                {/* ================= CONTINUE BUTTON ================= */}

                <div className="flex flex-col sm:flex-row justify-center gap-4 mt-7">

                    <button
                        type="button"
                        disabled={!selectedRole}
                        onClick={() => continueToAuth("login")}
                        className={`w-full sm:w-72 flex items-center justify-center gap-3 py-4 rounded-xl font-semibold text-base transition duration-300 ${
                            selectedRole
                                ? "bg-primary text-white hover:bg-secondary shadow-md"
                                : "bg-gray-200 text-gray-400 cursor-not-allowed"
                        }`}
                    >
                        Login
                        <ArrowRight size={20} />
                    </button>

                    <button
                        type="button"
                        disabled={!selectedRole}
                        onClick={() => continueToAuth("register")}
                        className={`w-full sm:w-72 flex items-center justify-center gap-3 py-4 rounded-xl font-semibold text-base transition duration-300 ${
                            selectedRole
                                ? "border-2 border-primary text-primary hover:bg-sage"
                                : "border-2 border-gray-200 text-gray-400 cursor-not-allowed"
                        }`}
                    >
                        Create Account
                        <ArrowRight size={20} />
                    </button>

                </div>


                {/* ================= FOOTER ================= */}

                <p className="text-center text-gray-400 text-sm mt-14">

                    © {new Date().getFullYear()} Blanket Run.
                    Share Warmth. Deliver Hope.

                </p>

            </main>

        </div>
    );
};

export default RoleSelection;