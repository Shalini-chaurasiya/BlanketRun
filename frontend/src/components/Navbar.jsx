import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Menu,
    X,
    Bell,
    User,
    LayoutDashboard,
    LogOut,
    ChevronDown,
    BellOff
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import toast from "react-hot-toast";
import Button from "./ui/Button.jsx";
import Logo from "./ui/Logo.jsx";
import { onNight } from "./ui/styles.js";

const iconButton =
    "relative flex size-11 shrink-0 items-center justify-center rounded-control transition-colors hover:bg-night-line";

const menuItem =
    "flex min-h-11 w-full items-center gap-3 px-5 py-2 text-left font-medium transition-colors hover:bg-fog";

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
        { name: "How it works", path: "/#how-it-works" },
        { name: "Get involved", path: "/#roles" }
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
        collectionCentre: "Collection centre",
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


    const initial = user?.name?.charAt(0).toUpperCase() || "U";

    return (
        <nav className={`${onNight} sticky top-0 z-50`}>
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
                <div className="flex h-16 items-center justify-between gap-4">
                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="flex min-h-11 items-center rounded-control"
                    >
                        <Logo light />
                    </Link>

                    {/* ================= DESKTOP NAVIGATION ================= */}

                    <div className="hidden items-center gap-2 lg:flex">
                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.path}
                                onClick={closeMenus}
                                className="flex min-h-11 items-center rounded-control px-3 font-medium underline-offset-4 hover:underline"
                            >
                                {link.name}
                            </a>
                        ))}
                    </div>

                    {/* ================= RIGHT SECTION ================= */}

                    <div className="flex items-center gap-1 sm:gap-2">
                        {loading ? (
                            <div
                                aria-hidden="true"
                                className="size-9 rounded-full bg-night-line"
                            />
                        ) : user ? (
                            <>
                                {/* ================= NOTIFICATIONS ================= */}

                                <div className="relative" ref={notificationRef}>
                                    <button
                                        onClick={() => {
                                            setNotificationOpen(!notificationOpen);
                                            setProfileOpen(false);
                                            setIsOpen(false);
                                        }}
                                        aria-label="Notifications"
                                        aria-expanded={notificationOpen}
                                        className={iconButton}
                                    >
                                        <Bell size={24} />
                                        {notifications.length > 0 && (
                                            <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-xs font-bold text-ink">
                                                {notifications.length}
                                            </span>
                                        )}
                                    </button>

                                    {notificationOpen && (
                                        <div className="fixed right-4 top-[4.5rem] z-50 w-[calc(100vw-2rem)] overflow-hidden rounded-panel border border-rule bg-paper text-ink sm:absolute sm:right-0 sm:top-14 sm:w-80">
                                            <h3 className="border-b border-rule px-5 py-3 text-lg">
                                                Notifications
                                            </h3>

                                            {notifications.length === 0 ? (
                                                <div className="px-5 py-6">
                                                    <BellOff
                                                        size={24}
                                                        aria-hidden="true"
                                                        className="text-slate"
                                                    />
                                                    <p className="mt-2 font-semibold">
                                                        No notifications yet
                                                    </p>
                                                    <p className="text-sm text-slate">
                                                        Open your dashboard to see updates
                                                        about your pickups and deliveries.
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="max-h-72 divide-y divide-rule overflow-y-auto">
                                                    {notifications.map((item) => (
                                                        <div
                                                            key={item.notificationId}
                                                            className="px-5 py-3"
                                                        >
                                                            <p className="text-sm font-semibold">
                                                                {item.title}
                                                            </p>
                                                            <p className="mt-1 text-sm">
                                                                {item.message}
                                                            </p>
                                                            <p className="mt-1 text-xs text-slate">
                                                                {item.time}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* ================= PROFILE ================= */}

                                <div className="relative" ref={profileRef}>
                                    <button
                                        onClick={() => {
                                            setProfileOpen(!profileOpen);
                                            setNotificationOpen(false);
                                            setIsOpen(false);
                                        }}
                                        aria-label="Open profile menu"
                                        aria-expanded={profileOpen}
                                        className="flex min-h-11 items-center gap-2 rounded-control px-1 hover:bg-night-line"
                                    >
                                        {user?.profile?.profileImage ? (
                                            <img
                                                src={user.profile.profileImage}
                                                alt="Profile"
                                                width="36"
                                                height="36"
                                                className="size-9 rounded-full object-cover"
                                            />
                                        ) : (
                                            <span className="flex size-9 items-center justify-center rounded-full bg-paper text-lg font-bold text-night">
                                                {initial}
                                            </span>
                                        )}
                                        <span className="hidden max-w-32 truncate font-medium md:block">
                                            {user?.name?.split(" ")[0]}
                                        </span>
                                        <ChevronDown
                                            size={18}
                                            className={`hidden sm:block ${profileOpen ? "rotate-180" : ""}`}
                                        />
                                    </button>

                                    {profileOpen && (
                                        <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-panel border border-rule bg-paper text-ink">
                                            <div className="flex items-center gap-3 border-b border-rule px-5 py-4">
                                                {user?.profile?.profileImage ? (
                                                    <img
                                                        src={user.profile.profileImage}
                                                        alt="Profile"
                                                        width="44"
                                                        height="44"
                                                        className="size-11 shrink-0 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-night text-xl font-bold text-paper">
                                                        {initial}
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <h3 className="truncate text-base">
                                                        {user?.name}
                                                    </h3>
                                                    <p className="truncate text-sm text-slate">
                                                        {user?.email}
                                                    </p>
                                                    <p className="text-sm">
                                                        {roleNames[user?.role] ||
                                                            "Role not selected"}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="py-1">
                                                <button
                                                    onClick={handleProfile}
                                                    className={menuItem}
                                                >
                                                    <User size={19} aria-hidden="true" />
                                                    My profile
                                                </button>
                                                <button
                                                    onClick={handleDashboard}
                                                    className={menuItem}
                                                >
                                                    <LayoutDashboard
                                                        size={19}
                                                        aria-hidden="true"
                                                    />
                                                    Dashboard
                                                </button>
                                            </div>

                                            <div className="border-t border-rule py-1">
                                                <button
                                                    onClick={handleLogout}
                                                    className={menuItem + " text-brick"}
                                                >
                                                    <LogOut size={19} aria-hidden="true" />
                                                    Log out
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            /* ================= LOG IN AND REGISTER ================= */

                            <div className="hidden items-center gap-2 lg:flex">
                                <Button to="/select-role" variant="quietOnNight">
                                    Log in
                                </Button>
                                <Button to="/select-role" variant="paper">
                                    Register
                                </Button>
                            </div>
                        )}

                        {/* ================= MOBILE MENU BUTTON ================= */}

                        <button
                            className={`${iconButton} -mr-2 lg:hidden`}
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
                    <div className="flex flex-col border-t border-paper/25 pb-5 pt-2 lg:hidden">
                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.path}
                                onClick={closeMenus}
                                className="flex min-h-12 items-center text-lg font-medium"
                            >
                                {link.name}
                            </a>
                        ))}

                        {/* Only when logged out */}

                        {!user && !loading && (
                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <Button
                                    to="/select-role"
                                    onClick={closeMenus}
                                    variant="quietOnNight"
                                    className="border border-paper/60"
                                >
                                    Log in
                                </Button>
                                <Button
                                    to="/select-role"
                                    onClick={closeMenus}
                                    variant="paper"
                                >
                                    Register
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
