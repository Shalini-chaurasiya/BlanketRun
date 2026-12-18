import { Layers, Bell, UserCircle } from "lucide-react";
import { Link } from "react-router-dom";
export default function VolunteerNavbar({ go, busy }) {
    return (
        <header className="bg-[#073e30] text-white flex h-20 shrink-0 items-center gap-5 px-5 sm:px-10">
            <Link to="/" className="flex gap-3 font-bold text-2xl">
                <Layers size={32} />
                Blanket Run
            </Link>
            <span className="hidden sm:block pl-5 border-l border-white/40">
                Winter Clothing Donation
            </span>
            <button
                className="ml-auto"
                disabled={busy}
                aria-label="Notifications"
                onClick={() => go("Notifications")}
            >
                <Bell />
            </button>
            <Link to="/profile" aria-label="My profile">
                <UserCircle size={28} />
            </Link>
        </header>
    );
}
