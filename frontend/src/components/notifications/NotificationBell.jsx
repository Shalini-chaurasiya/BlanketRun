import { Bell } from "lucide-react";
import useNotifications from "../../hooks/useNotifications.js";

export default function NotificationBell({ go, busy, className = "" }) {
    const { unreadCount } = useNotifications();

    return (
        <button
            type="button"
            className={"relative p-1 disabled:opacity-50 " + className}
            disabled={busy}
            aria-label={
                unreadCount
                    ? `Notifications, ${unreadCount} unread`
                    : "Notifications"
            }
            onClick={() => go("Notifications")}
        >
            <Bell />
            {unreadCount > 0 && (
                <span
                    aria-hidden="true"
                    className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-amber-400 px-1 text-center text-xs font-bold leading-5 text-emerald-950"
                >
                    {unreadCount > 9 ? "9+" : unreadCount}
                </span>
            )}
        </button>
    );
}
