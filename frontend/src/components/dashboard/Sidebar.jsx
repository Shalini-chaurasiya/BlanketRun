import { Link } from "react-router-dom";
import {
    House,
    MapPin,
    Box,
    Layers,
    CirclePlus,
    Truck,
    History,
    Bell,
    User,
    LogOut,
} from "lucide-react";
const sections = [
    ["Collection", MapPin],
    ["Donations", Box],
    ["Inventory", Layers],
    ["Add Donation", CirclePlus],
    ["Pickups", Truck],
    ["History", History],
    ["Notifications", Bell],
];

export default function Sidebar({ page, navigate, busy, logout }) {
    return (
        <nav
            aria-label="Collection centre"
            className="collection-centre-sidebar flex shrink-0 gap-2 overflow-x-auto overflow-y-hidden border-b border-stone-200 px-3 py-3 lg:h-full lg:w-60 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:border-b-0 lg:border-r lg:py-8"
        >
            <Link className="flex items-center gap-3 p-3 font-semibold" to="/">
                <House size={20} />
                Home
            </Link>
            {sections.map(([label, Icon]) => (
                <button
                    key={label}
                    aria-pressed={page === label}
                    disabled={busy}
                    onClick={() => navigate(label)}
                    className={
                        "flex gap-3 items-center whitespace-nowrap rounded-xl px-4 py-3 font-semibold " +
                        (page === label ? "bg-[#d7ebc6]" : "hover:bg-white")
                    }
                >
                    <Icon size={20} />
                    {label}
                </button>
            ))}
            <Link
                to="/profile"
                className="lg:mt-auto flex items-center gap-3 whitespace-nowrap px-4 py-3 font-semibold"
            >
                <User size={20} />
                My Profile
            </Link>
            <button
                onClick={logout}
                className="flex items-center gap-3 px-4 py-3 font-semibold whitespace-nowrap"
            >
                <LogOut size={20} />
                Log out
            </button>
        </nav>
    );
}
