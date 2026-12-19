import { Link } from "react-router-dom";

import {
    Heart,
    Truck,
    Building2,
    HandHeart,
    Package,
    ArrowRight,
    Snowflake,
    Home as ShelterIcon,
    CheckCircle2
} from "lucide-react";

import { motion, useReducedMotion } from "framer-motion";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const Home = () => {

    const reduceMotion = useReducedMotion();

    const steps = [
        {
            icon: Heart,
            title: "Donate Essentials",
            description:
                "Donate blankets and winter clothing through a collection centre or request a home pickup."
        },
        {
            icon: Package,
            title: "Collect & Verify",
            description:
                "Collection centres receive, verify and manage donated winter essentials."
        },
        {
            icon: Truck,
            title: "Deliver with Care",
            description:
                "Volunteers collect available donations and deliver them to shelters."
        },
        {
            icon: ShelterIcon,
            title: "Receive Warmth",
            description:
                "Shelters receive essential supplies and confirm successful deliveries."
        }
    ];

    const roles = [
        {
            icon: Heart,
            title: "Donor",
            description:
                "Give your unused blankets, jackets and winter essentials a meaningful second life.",
            button: "Become a Donor",
            to: "/register?role=donor",
            color: "bg-rose-100 text-rose-600"
        },
        {
            icon: HandHeart,
            title: "Volunteer",
            description:
                "Help collect and deliver winter essentials to people who need them most.",
            button: "Join as Volunteer",
            to: "/register?role=volunteer",
            color: "bg-emerald-100 text-emerald-700"
        },
        {
            icon: Building2,
            title: "Collection Centre",
            description:
                "Receive donations, manage inventory and coordinate volunteer pickups.",
            button: "Register Centre",
            to: "/register?role=collectionCentre",
            color: "bg-blue-100 text-blue-600"
        },
        {
            icon: ShelterIcon,
            title: "Shelter",
            description:
                "Request winter essentials and coordinate deliveries for your community.",
            button: "Register Shelter",
            to: "/register?role=shelter",
            color: "bg-amber-100 text-amber-600"
        }
    ];

    return (
        <>
            <Navbar />

            <main>

                {/* ================= HERO SECTION ================= */}

                <section
                    id="home"
                    className="bg-cream overflow-hidden"
                >

                    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">

                        {/* Left Content */}

                        <motion.div
                            initial={reduceMotion ? false : {
                                opacity: 0,
                                y: 30
                            }}
                            animate={{
                                opacity: 1,
                                y: 0
                            }}
                            transition={{ duration: 0.7 }}
                        >

                            <div className="inline-flex items-center gap-2 bg-sage text-primary px-4 py-2 rounded-full mb-6">

                                <Snowflake size={18} />

                                <span className="text-sm font-semibold">
                                    Winter Donation Initiative
                                </span>

                            </div>

                            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight text-primary">

                                Share Warmth.

                                <br />

                                <span className="text-secondary">
                                    Deliver Hope.
                                </span>

                            </h1>

                            <p className="mt-6 text-lg text-gray-600 leading-8 max-w-xl">

                                Connecting donors, volunteers, collection
                                centres and shelters to ensure that winter
                                essentials reach those who need them most.

                            </p>

                            <div className="flex flex-wrap gap-4 mt-8">

                                <Link
                                    to="/register?role=donor"
                                    className="flex items-center gap-2 bg-primary text-white px-7 py-4 rounded-xl font-semibold hover:bg-secondary transition shadow-md"
                                >

                                    <Heart size={20} />

                                    Donate Now

                                </Link>

                                <Link
                                    to="/register?role=volunteer"
                                    className="flex items-center gap-2 border-2 border-primary text-primary px-7 py-4 rounded-xl font-semibold hover:bg-primary hover:text-white transition"
                                >

                                    <HandHeart size={20} />

                                    Join as Volunteer

                                </Link>

                            </div>

                            <div className="flex flex-wrap gap-5 mt-8 text-sm text-gray-600">

                                <div className="flex items-center gap-2">

                                    <CheckCircle2
                                        size={18}
                                        className="text-secondary"
                                    />

                                    Free to participate

                                </div>

                                <div className="flex items-center gap-2">

                                    <CheckCircle2
                                        size={18}
                                        className="text-secondary"
                                    />

                                    Track your donations

                                </div>

                            </div>

                        </motion.div>

                        {/* Right Illustration */}

                        <motion.div
                            initial={reduceMotion ? false : {
                                opacity: 0,
                                scale: 0.95
                            }}
                            animate={{
                                opacity: 1,
                                scale: 1
                            }}
                            transition={{ duration: 0.8 }}
                            className="relative"
                        >

                            <div className="absolute inset-0 bg-sage rounded-full blur-3xl opacity-60" />

                            <img
                                src="/Hero.png"
                                alt="Volunteers distributing winter blankets"
                                className="relative w-full max-w-xl mx-auto rounded-3xl"
                            />

                        </motion.div>

                    </div>

                </section>


                {/* ================= ABOUT SECTION ================= */}

                <section
                    id="about"
                    className="bg-primary text-white py-16"
                >

                    <div className="max-w-5xl mx-auto px-6 text-center">

                        <span className="text-emerald-200 font-semibold tracking-widest uppercase text-sm">
                            Our Mission
                        </span>

                        <h2 className="text-3xl md:text-4xl font-bold mt-4">
                            No One Should Face Winter Alone
                        </h2>

                        <p className="text-emerald-50 text-lg leading-8 mt-6">

                            Blanket Run brings communities together to
                            distribute donated winter essentials efficiently.
                            By coordinating available supplies, shelter
                            requirements and volunteer deliveries, we help
                            reduce unnecessary delays and ensure donations
                            reach the right places.

                        </p>

                    </div>

                </section>


                {/* ================= HOW IT WORKS ================= */}

                <section
                    id="how-it-works"
                    className="py-20 bg-white"
                >

                    <div className="max-w-7xl mx-auto px-6 lg:px-10">

                        <div className="text-center mb-14">

                            <p className="text-secondary font-semibold uppercase tracking-widest text-sm">
                                Simple Process
                            </p>

                            <h2 className="text-4xl font-bold text-primary mt-3">
                                How Blanket Run Works
                            </h2>

                            <p className="mt-4 text-gray-600">
                                From your doorstep to someone who needs warmth.
                            </p>

                        </div>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">

                            {steps.map((step, index) => {

                                const Icon = step.icon;

                                return (
                                    <motion.div
                                        key={step.title}
                                        whileHover={
                                            reduceMotion ? {} : { y: -6 }
                                        }
                                        className="relative bg-cream rounded-2xl p-7 border border-gray-100"
                                    >

                                        <span className="absolute top-5 right-5 text-4xl font-bold text-emerald-100">
                                            0{index + 1}
                                        </span>

                                        <div className="w-14 h-14 bg-sage text-primary rounded-xl flex items-center justify-center mb-5">

                                            <Icon size={28} />

                                        </div>

                                        <h3 className="text-xl font-bold text-primary mb-3">
                                            {step.title}
                                        </h3>

                                        <p className="text-gray-600 leading-7">
                                            {step.description}
                                        </p>

                                    </motion.div>
                                );
                            })}

                        </div>

                    </div>

                </section>


                {/* ================= USER ROLES ================= */}

                <section
                    id="roles"
                    className="py-20 bg-cream"
                >

                    <div className="max-w-7xl mx-auto px-6 lg:px-10">

                        <div className="text-center mb-14">

                            <p className="text-secondary font-semibold uppercase tracking-widest text-sm">
                                Get Involved
                            </p>

                            <h2 className="text-4xl font-bold text-primary mt-3">
                                Everyone Has a Role to Play
                            </h2>

                            <p className="mt-4 text-gray-600">
                                Choose how you would like to make a difference.
                            </p>

                        </div>

                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">

                            {roles.map((role) => {

                                const Icon = role.icon;

                                return (
                                    <motion.div
                                        key={role.title}
                                        whileHover={
                                            reduceMotion ? {} : { y: -6 }
                                        }
                                        className="bg-white rounded-2xl p-7 shadow-sm hover:shadow-lg border border-gray-100 transition-shadow flex flex-col"
                                    >

                                        <div
                                            className={`w-14 h-14 rounded-xl flex items-center justify-center mb-5 ${role.color}`}
                                        >
                                            <Icon size={28} />
                                        </div>

                                        <h3 className="text-xl font-bold text-primary mb-3">
                                            {role.title}
                                        </h3>

                                        <p className="text-gray-600 leading-7 mb-6 flex-1">
                                            {role.description}
                                        </p>

                                        <Link
                                            to={role.to}
                                            className="flex items-center gap-2 text-secondary font-semibold hover:text-primary"
                                        >
                                            {role.button}

                                            <ArrowRight size={18} />

                                        </Link>

                                    </motion.div>
                                );
                            })}

                        </div>

                    </div>

                </section>


                {/* ================= CTA SECTION ================= */}

                <section className="bg-white py-16 px-6">

                    <div className="max-w-6xl mx-auto bg-sage rounded-3xl py-14 px-6 text-center">

                        <Heart
                            size={42}
                            className="mx-auto mb-5 text-primary"
                        />

                        <h2 className="text-3xl md:text-4xl font-bold text-primary">
                            A Little Warmth Goes a Long Way
                        </h2>

                        <p className="mt-4 text-gray-600 text-lg">
                            Join our community and help make this winter
                            a little warmer for everyone.
                        </p>

                        <Link
                            to="/select-role"
                            className="inline-flex items-center gap-2 bg-primary text-white px-8 py-4 rounded-xl mt-7 font-semibold hover:bg-secondary transition"
                        >
                            Get Started

                            <ArrowRight size={20} />
                        </Link>

                    </div>

                </section>

            </main>

            <Footer />
        </>
    );
};

export default Home;