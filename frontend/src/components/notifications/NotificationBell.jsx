import { Bell } from "lucide-react";
import useNotifications from "../../hooks/useNotifications.js";

export default function NotificationBell({ go, busy, className = "" }) {
    const { unreadCount } = useNotifications();

    return (
        <button
            type="button"
            className={
                "relative flex size-11 shrink-0 items-center justify-center rounded-control disabled:opacity-50 " +
                className
            }
            disabled={busy}
            aria-label={
                unreadCount
                    ? `Notifications, ${unreadCount} unread`
                    : "Notifications"
            }
            onClick={() => go("Notifications")}
        >
            <Bell size={24} />
            {unreadCount > 0 && (
                <span
                    aria-hidden="true"
                    className="absolute right-0 top-0.5 min-w-5 rounded-full bg-marigold px-1 text-center text-xs font-bold leading-5 text-ink"
                >
                    {unreadCount > 9 ? "9+" : unreadCount}
                </span>
            )}
        </button>
    );
}
