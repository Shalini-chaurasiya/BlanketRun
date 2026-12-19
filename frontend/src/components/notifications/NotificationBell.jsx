import { Bell } from "lucide-react";
import useNotifications from "../../hooks/useNotifications.js";

export default function NotificationBell({ go, busy, className = "" }) {
    const { unreadCount } = useNotifications();

    return (
        <button
            type="button"
            className={
                "relative inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/10 disabled:opacity-50 " +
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
            <Bell size={22} />
            {unreadCount > 0 && (
                <span
                    aria-hidden="true"
                    className="absolute right-0.5 top-0.5 min-w-5 rounded-full bg-amber-400 px-1 text-center text-[11px] font-bold leading-5 text-emerald-950 tabular-nums ring-2 ring-primary"
                >
                    {unreadCount > 9 ? "9+" : unreadCount}
                </span>
            )}
        </button>
    );
}
