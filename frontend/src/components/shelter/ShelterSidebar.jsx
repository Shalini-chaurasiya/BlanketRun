import {
    House,
    ClipboardList,
    SquarePlus,
    Package,
    Truck,
    History,
    Bell,
    User,
    LogOut,
} from "lucide-react";
import { Link } from "react-router-dom";
const menu = [
    ["Dashboard", House],
    ["My Requirements", ClipboardList],
    ["Create Requirement", SquarePlus],
    ["Edit Remaining Need", Package],
    ["Incoming Deliveries", Truck],
    ["Delivery History", History],
    ["Notifications", Bell],
];
export default function ShelterSidebar({ page, go, logout, busy }) {
    const style =
        "flex items-center gap-3 p-3 font-medium whitespace-nowrap rounded-xl hover:bg-[#e9f3df]";
    return (
        <nav
            aria-label="Shelter"
            className="flex shrink-0 gap-2 overflow-x-auto overflow-y-hidden border-b border-stone-200 p-3 lg:h-full lg:w-64 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:border-b-0 lg:border-r lg:pt-7"
        >
            {menu.map(([title, Icon]) => (
                <button
                    key={title}
                    disabled={busy}
                    aria-pressed={page === title}
                    onClick={() => go(title)}
                    className={style + (page === title ? " bg-[#d7ebc6]" : "")}
                >
                    <Icon size={20} />
                    {title}
                </button>
            ))}
            <Link className={style + " lg:mt-auto"} to="/profile">
                <User />
                My Profile
            </Link>
            <button className={style} disabled={busy} onClick={logout}>
                <LogOut />
                Logout
            </button>
        </nav>
    );
}
