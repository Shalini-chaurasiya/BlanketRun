import { CircleUser } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import NotificationBell from "../notifications/NotificationBell.jsx";
import Logo from "./Logo.jsx";
import { onPine } from "./styles.js";

// The top bar of every dashboard: brand, who you are, notifications, profile.
export default function RoleBar({ role, go, busy }) {
    const { user } = useAuth();
    const city = user?.profile?.city;

    return (
        <header className={`${onPine} flex h-16 shrink-0 items-center gap-2 px-4 sm:px-6`}>
            <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-4">
                <Link
                    to="/"
                    className="flex min-h-9 items-center rounded-control sm:min-h-11"
                >
                    <Logo light />
                </Link>
                <span className="-mt-1 truncate text-xs text-pine-tint sm:mt-0 sm:border-l sm:border-paper/30 sm:pl-4 sm:text-sm">
                    {city ? `${role}, ${city}` : role}
                </span>
            </div>
            <NotificationBell className="ml-auto" go={go} busy={busy} />
            <Link
                to="/profile"
                aria-label="My profile"
                className="flex size-11 shrink-0 items-center justify-center rounded-control"
            >
                <CircleUser size={26} />
            </Link>
        </header>
    );
}
