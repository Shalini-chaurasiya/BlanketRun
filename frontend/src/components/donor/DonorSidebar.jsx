import {
    House,
    ClipboardList,
    MapPin,
    LocateFixed,
    History,
    Clock,
    Bell,
    User,
    LogOut
} from "lucide-react";

import { Link } from "react-router-dom";


// ================= SIDEBAR MENU =================

const menu = [

    ["Dashboard", House],

    ["Donate Items", ClipboardList],

    ["Collection Centres", MapPin],

    ["My Donations", Clock],

    ["Live Tracking", LocateFixed],

    ["Donation History", History],

    ["Notifications", Bell]
];


// ================= DONOR SIDEBAR =================

const DonorSidebar = ({
    page,
    go,
    logout,
    busy
}) => {

    const style =
        "flex items-center gap-3 p-3 font-medium whitespace-nowrap rounded-xl hover:bg-[#e9f3df] transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed";


    return (

        <nav
            aria-label="Donor"
            className="flex lg:flex-col gap-2 p-3 lg:pt-7 lg:w-64 shrink-0 overflow-x-auto border-b lg:border-r border-stone-200"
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

export default DonorSidebar;