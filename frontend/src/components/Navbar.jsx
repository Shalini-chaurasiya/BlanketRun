import ThemeToggle from "./ThemeToggle.jsx";
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Menu,
    X,
    Layers,
    Bell,
    User,
    LayoutDashboard,
    LogOut,
    ChevronDown,
    BellOff
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import toast from "react-hot-toast";

const Navbar = () => {

    const navigate = useNavigate();

    const { user, logout, loading } = useAuth();

    const [isOpen, setIsOpen] = useState(false);

    const [profileOpen, setProfileOpen] = useState(false);

    const [notificationOpen, setNotificationOpen] = useState(false);

    const profileRef = useRef(null);

    const notificationRef = useRef(null);

    // Notifications will be connected with backend later
    const notifications = [];

    const navLinks = [
        { name: "Home", path: "/#home" },
        { name: "About", path: "/#about" },
        { name: "How It Works", path: "/#how-it-works" },
        { name: "Get Involved", path: "/#roles" }
    ];

    // Role-based dashboard routes
    const dashboardRoutes = {
        donor: "/donor/dashboard",
        volunteer: "/volunteer/dashboard",
        collectionCentre: "/centre/dashboard",
        shelter: "/shelter/dashboard"
    };

    // Display role names
    const roleNames = {
        donor: "Donor",
        volunteer: "Volunteer",
        collectionCentre: "Collection Centre",
        shelter: "Shelter"
    };

    // Close dropdown when clicking outside
    useEffect(() => {

        const handleClickOutside = (event) => {

            if (
                profileRef.current &&
                !profileRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }

            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setNotificationOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setProfileOpen(false);
                setNotificationOpen(false);
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };

    }, []);


    // Close all menus
    const closeMenus = () => {
        setProfileOpen(false);
        setNotificationOpen(false);
        setIsOpen(false);
    };


    // Handle Dashboard Navigation
    const handleDashboard = () => {

        closeMenus();

        if (!user?.role) {
            navigate("/select-role");
            return;
        }

        if (!user?.isProfileComplete) {
            navigate("/complete-profile");
            return;
        }

        navigate(dashboardRoutes[user.role] || "/");
    };


    // Handle Profile Navigation
    const handleProfile = () => {

        closeMenus();

        if (!user?.role) {
            navigate("/select-role");
            return;
        }

        if (!user?.isProfileComplete) {
            navigate("/complete-profile");
            return;
        }

        navigate("/profile");
    };


    // Handle Logout
    const handleLogout = () => {

        logout();

        closeMenus();

        toast.success("Logged out successfully");

        navigate("/", { replace: true });
    };


    return (
        <nav className="bg-primary text-white sticky top-0 z-50 shadow-md">

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">

                <div className="flex justify-between items-center h-20">

                    {/* ================= LOGO ================= */}

                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="flex items-center gap-2 sm:gap-3"
                    >

                        <Layers
                            size={34}
                            className="shrink-0"
                        />

                        <span className="text-xl sm:text-2xl font-bold">
                            Blanket Run
                        </span>

                    </Link>


                    {/* ================= DESKTOP NAVIGATION ================= */}

                    <div className="hidden lg:flex items-center gap-8">

                        {navLinks.map((link) => (

                            <a
                                key={link.name}
                                href={link.path}
                                onClick={closeMenus}
                                className="hover:text-amber-300 transition duration-300 font-medium"
                            >
                                {link.name}
                            </a>

                        ))}

                    </div>


                    {/* ================= RIGHT SECTION ================= */}

                    <div className="flex items-center gap-1 sm:gap-5">
                        <ThemeToggle />


                        {/* Loading State */}

                        {loading ? (

                            <div className="w-10 h-10 rounded-full bg-emerald-700 animate-pulse" />

                        ) : user ? (

                            <>

                                {/* ================= NOTIFICATION BELL ================= */}

                                <div
                                    className="relative"
                                    ref={notificationRef}
                                >

                                    <button
                                        onClick={() => {
                                            setNotificationOpen(!notificationOpen);
                                            setProfileOpen(false);
                                            setIsOpen(false);
                                        }}
                                        aria-label="Notifications"
                                        aria-expanded={notificationOpen}
                                        className="relative p-2 rounded-full hover:bg-emerald-800 transition"
                                    >

                                        <Bell size={24} />

                                        {/* Notification Count */}

                                        {notifications.length > 0 && (

                                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-semibold">

                                                {notifications.length}

                                            </span>

                                        )}

                                    </button>


                                    {/* Notification Dropdown */}

                                    {notificationOpen && (

                                        <div className="fixed sm:absolute top-20 sm:top-14 right-4 sm:right-0 w-[calc(100vw-2rem)] sm:w-80 bg-white text-gray-800 rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">

                                            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">

                                                <h3 className="font-bold text-lg text-primary">
                                                    Notifications
                                                </h3>

                                                <Bell
                                                    size={19}
                                                    className="text-secondary"
                                                />

                                            </div>


                                            {notifications.length === 0 ? (

                                                <div className="flex flex-col items-center justify-center py-10 px-5">

                                                    <div className="bg-sage rounded-full p-4 mb-3">

                                                        <BellOff
                                                            size={28}
                                                            className="text-secondary"
                                                        />

                                                    </div>

                                                    <p className="font-semibold text-gray-700">
                                                        Live alerts live in your dashboard
                                                    </p>

                                                    <p className="text-center text-sm text-gray-500 mt-1">
                                                        Open your dashboard to view pickups, deliveries, and updates.
                                                    </p>

                                                    <button
                                                        type="button"
                                                        onClick={handleDashboard}
                                                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary"
                                                    >
                                                        <LayoutDashboard size={16} />
                                                        Open Dashboard
                                                    </button>

                                                </div>

                                            ) : (

                                                <div className="max-h-72 overflow-y-auto">

                                                    {notifications.map((item) => (

                                                        <div
                                                            key={item.notificationId}
                                                            className="px-5 py-4 border-b border-gray-100 hover:bg-sage transition"
                                                        >

                                                            <p className="font-semibold text-sm">
                                                                {item.title}
                                                            </p>

                                                            <p className="text-sm text-gray-500 mt-1">
                                                                {item.message}
                                                            </p>

                                                            <p className="text-xs text-gray-400 mt-2">
                                                                {item.time}
                                                            </p>

                                                        </div>

                                                    ))}

                                                </div>

                                            )}

                                        </div>

                                    )}

                                </div>


                                {/* ================= PROFILE SECTION ================= */}

                                <div
                                    className="relative"
                                    ref={profileRef}
                                >

                                    <button
                                        onClick={() => {
                                            setProfileOpen(!profileOpen);
                                            setNotificationOpen(false);
                                            setIsOpen(false);
                                        }}
                                        aria-label="Open profile menu"
                                        aria-expanded={profileOpen}
                                        className="flex items-center gap-2 group"
                                    >

                                        {/* Profile Image */}

                                        {user?.profile?.profileImage ? (

                                            <img
                                                src={user.profile.profileImage}
                                                alt="Profile"
                                                className="w-11 h-11 rounded-full object-cover border-2 border-white"
                                            />

                                        ) : (

                                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-amber-100 text-primary flex items-center justify-center font-bold text-xl border-2 border-white group-hover:bg-amber-200 transition">

                                                {user?.name?.charAt(0).toUpperCase() || "U"}

                                            </div>

                                        )}


                                        {/* Username */}

                                        <span className="hidden md:block font-medium max-w-32 truncate">

                                            {user?.name?.split(" ")[0]}

                                        </span>


                                        {/* Dropdown Arrow */}

                                        <ChevronDown
                                            size={18}
                                            className={`hidden sm:block transition-transform duration-300 ${
                                                profileOpen ? "rotate-180" : ""
                                            }`}
                                        />

                                    </button>


                                    {/* ================= PROFILE DROPDOWN ================= */}

                                    {profileOpen && (

                                        <div className="absolute top-14 right-0 w-64 bg-white text-gray-800 border border-gray-100 rounded-2xl shadow-xl overflow-hidden z-50">


                                            {/* User Information */}

                                            <div className="p-5 bg-sage border-b border-gray-100">

                                                <div className="flex items-center gap-3">

                                                    {user?.profile?.profileImage ? (

                                                        <img
                                                            src={user.profile.profileImage}
                                                            alt="Profile"
                                                            className="w-12 h-12 rounded-full object-cover shrink-0"
                                                        />

                                                    ) : (

                                                        <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center text-xl font-bold shrink-0">

                                                            {user?.name?.charAt(0).toUpperCase() || "U"}

                                                        </div>

                                                    )}

                                                    <div className="min-w-0">

                                                        <h3 className="font-bold text-primary truncate">

                                                            {user?.name}

                                                        </h3>

                                                        <p className="text-xs text-gray-500 truncate">

                                                            {user?.email}

                                                        </p>

                                                    </div>

                                                </div>


                                                {/* Role Badge */}

                                                <div className="mt-3">

                                                    <span className="inline-flex bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full">

                                                        {roleNames[user?.role] || "Role Not Selected"}

                                                    </span>

                                                </div>

                                            </div>


                                            {/* Dropdown Options */}

                                            <div className="py-2">

                                                {/* My Profile */}

                                                <button
                                                    onClick={handleProfile}
                                                    className="w-full flex items-center gap-3 px-5 py-3 text-left text-gray-700 hover:bg-sage hover:text-primary transition"
                                                >

                                                    <User size={19} />

                                                    <span className="font-medium text-sm">
                                                        My Profile
                                                    </span>

                                                </button>


                                                {/* Dashboard */}

                                                <button
                                                    onClick={handleDashboard}
                                                    className="w-full flex items-center gap-3 px-5 py-3 text-left text-gray-700 hover:bg-sage hover:text-primary transition"
                                                >

                                                    <LayoutDashboard size={19} />

                                                    <span className="font-medium text-sm">
                                                        Dashboard
                                                    </span>

                                                </button>

                                            </div>


                                            {/* Logout */}

                                            <div className="border-t border-gray-100 py-2">

                                                <button
                                                    onClick={handleLogout}
                                                    className="w-full flex items-center gap-3 px-5 py-3 text-left text-red-500 hover:bg-red-50 transition"
                                                >

                                                    <LogOut size={19} />

                                                    <span className="font-semibold text-sm">
                                                        Logout
                                                    </span>

                                                </button>

                                            </div>

                                        </div>

                                    )}

                                </div>

                            </>

                        ) : (

                            /* ================= LOGIN AND REGISTER ================= */

                            <div className="hidden lg:flex items-center gap-4">

                                <Link
                                    to="/select-role"
                                    className="border border-white px-5 py-2 rounded-lg hover:bg-white hover:text-primary transition"
                                >
                                    Login
                                </Link>

                                <Link
                                    to="/select-role"
                                    className="bg-white text-primary px-5 py-2 rounded-lg font-semibold hover:bg-amber-100 transition"
                                >
                                    Register
                                </Link>

                            </div>

                        )}


                        {/* ================= MOBILE MENU BUTTON ================= */}

                        <button
                            className="lg:hidden"
                            onClick={() => {
                                setIsOpen(!isOpen);
                                setProfileOpen(false);
                                setNotificationOpen(false);
                            }}
                            aria-label="Toggle navigation"
                            aria-expanded={isOpen}
                        >

                            {isOpen ? <X /> : <Menu />}

                        </button>

                    </div>

                </div>


                {/* ================= MOBILE NAVIGATION ================= */}

                {isOpen && (

                    <div className="lg:hidden flex flex-col gap-5 pb-6 border-t border-emerald-700 pt-5">

                        {navLinks.map((link) => (

                            <a
                                key={link.name}
                                href={link.path}
                                onClick={closeMenus}
                                className="hover:text-amber-300 transition"
                            >
                                {link.name}
                            </a>

                        ))}


                        {/* Show authentication buttons only when logged out */}

                        {!user && !loading && (

                            <>

                                <Link
                                    to="/select-role"
                                    onClick={closeMenus}
                                    className="border border-white text-center py-3 rounded-lg font-semibold"
                                >
                                    Login
                                </Link>

                                <Link
                                    to="/select-role"
                                    onClick={closeMenus}
                                    className="bg-white text-primary text-center py-3 rounded-lg font-semibold"
                                >
                                    Register
                                </Link>

                            </>

                        )}

                    </div>

                )}

            </div>

        </nav>
    );
};

export default Navbar;