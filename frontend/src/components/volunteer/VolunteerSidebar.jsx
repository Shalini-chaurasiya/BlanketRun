import {
    House,
    ClipboardList,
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
    ["Available Pickups", ClipboardList],
    ["My Pickups", Package],
    ["Active Deliveries", Truck],
    ["Delivery History", History],
    ["Notifications", Bell],
];
export default function VolunteerSidebar({ page, go, logout, busy }) {
    const style =
        "flex items-center gap-3 p-3 font-medium whitespace-nowrap rounded-xl hover:bg-[#e9f3df]";
    return (
        <nav
            aria-label="Volunteer"
            className="flex lg:flex-col gap-2 p-3 lg:pt-7 lg:w-64 shrink-0 overflow-x-auto border-b lg:border-r border-stone-200"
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
