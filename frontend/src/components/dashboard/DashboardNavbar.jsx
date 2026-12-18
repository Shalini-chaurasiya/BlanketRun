import { Link } from "react-router-dom";
import { Layers, Bell } from "lucide-react";

export default function DashboardNavbar({ navigate, busy }) {
    return (
        <header className="bg-[#073e30] text-white flex h-[76px] shrink-0 items-center justify-between gap-4 px-5 sm:px-10">
            <Link to="/" className="flex items-center gap-3 text-2xl font-bold tracking-tight">
                <Layers size={34} />
                Blanket Run
            </Link>
            <span className="hidden sm:block font-medium">Winter Clothing Donation App</span>
            <button
                aria-label="Notifications"
                disabled={busy}
                className="disabled:opacity-50"
                onClick={() => navigate("Notifications")}
            >
                <Bell />
            </button>
        </header>
    );
}
