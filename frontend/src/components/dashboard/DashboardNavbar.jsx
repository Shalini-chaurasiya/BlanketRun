import { Link } from "react-router-dom";
import { Layers, UserCircle } from "lucide-react";
import NotificationBell from "../notifications/NotificationBell.jsx";

export default function DashboardNavbar({ navigate, busy }) {
    return (
        <header className="flex h-20 shrink-0 items-center gap-5 bg-primary px-5 text-white shadow-sm sm:px-10">
            <Link to="/" className="flex items-center gap-3 text-xl font-bold tracking-tight sm:text-2xl">
                <Layers size={32} className="shrink-0" />
                Blanket Run
            </Link>
            <span className="hidden border-l border-white/30 pl-5 text-sm font-medium text-emerald-50 sm:block">
                Collection Centre
            </span>
            <NotificationBell className="ml-auto" go={navigate} busy={busy} />
            <Link
                to="/profile"
                aria-label="My profile"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/10"
            >
                <UserCircle size={26} />
            </Link>
        </header>
    );
}
