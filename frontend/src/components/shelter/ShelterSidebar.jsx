import {
    House,
    ClipboardList,
    SquarePlus,
    Package,
    Truck,
    LocateFixed,
    History,
    Bell,
    User,
    LogOut
} from "lucide-react";

import { Link } from "react-router-dom";


// ================= SIDEBAR MENU =================

const menu = [

    ["Dashboard", House],

    ["My Requirements", ClipboardList],

    ["Create Requirement", SquarePlus],

    ["Edit Remaining Need", Package],

    ["Incoming Deliveries", Truck],

    ["Live Tracking", LocateFixed],

    ["Delivery History", History],

    ["Notifications", Bell]
];


// ================= SHELTER SIDEBAR =================

const ShelterSidebar = ({
    page,
    go,
    logout,
    busy
}) => {

    const style =
        "flex items-center gap-3 p-3 font-medium whitespace-nowrap rounded-xl hover:bg-[#e9f3df] transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed";


    return (

        <nav
            aria-label="Shelter"
            className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto overflow-y-hidden border-b border-stone-200 p-3 lg:h-full lg:w-64 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:border-b-0 lg:border-r lg:pt-7"
        >

            {/* ================= NAVIGATION MENU ================= */}

            {menu.map(([title, Icon]) => (

                <button
                    key={title}
                    type="button"
                    disabled={busy}
                    aria-pressed={page === title}
                    onClick={() => go(title)}
                    className={
                        style +
                        (page === title
                            ? " bg-[#d7ebc6]"
                            : "")
                    }
                >

                    <Icon size={20} />

                    {title}

                </button>

            ))}


            {/* ================= MY PROFILE ================= */}

            <Link
                className={style + " lg:mt-auto"}
                to="/profile"
            >

                <User size={20} />

                My Profile

            </Link>


            {/* ================= LOGOUT ================= */}

            <button
                type="button"
                className={style}
                disabled={busy}
                onClick={logout}
            >

                <LogOut size={20} />

                Logout

            </button>

        </nav>
    );
};

export default ShelterSidebar;