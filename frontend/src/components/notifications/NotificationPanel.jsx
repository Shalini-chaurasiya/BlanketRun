import {
    Ban,
    Bell,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    PackageCheck,
    Repeat,
    TimerOff,
    Truck,
    TriangleAlert,
    Undo2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useNotifications from "../../hooks/useNotifications.js";
import { timeAgo } from "../../utils/timeAgo.js";
import { linkButton, panel } from "../dashboard/dashboardStyles.js";
import { targetFor } from "./notificationTargets.js";

const icons = {
    donation_scheduled: CalendarDays,
    donation_cancelled: Ban,
    donation_received: PackageCheck,
    pickup_claimed: ClipboardList,
    pickup_cancelled: Ban,
    claim_expired: TimerOff,
    items_collected: Truck,
    delivery_completed: CheckCircle2,
    requirement_changed: TriangleAlert,
    excess_inventory: TriangleAlert,
    items_reassigned: Repeat,
    return_requested: Undo2,
    return_confirmed: Undo2,
};

export default function NotificationPanel({ go }) {
    const { user } = useAuth();
    const {
        notifications,
        unreadCount,
        loading,
        error,
        refresh,
        markRead,
        markAllRead,
    } = useNotifications();

    function open(notification) {
        if (!notification.read) markRead(notification.id);

        const target = targetFor(user.role, notification);
        if (target) go(target);
    }

    return (
        <section className={panel} aria-label="Notifications">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">
                    {unreadCount ? `${unreadCount} unread` : "Recent updates"}
                </h2>
                {unreadCount > 0 && (
                    <button
                        type="button"
                        className={linkButton}
                        onClick={markAllRead}
                    >
                        Mark all as read
                    </button>
                )}
            </div>

            {error && (
                <p role="alert" className="mb-4 rounded-xl bg-amber-100 p-3 text-amber-950">
                    {error}{" "}
                    <button type="button" className="underline" onClick={refresh}>
                        Retry
                    </button>
                </p>
            )}

            {loading && <p role="status">Loading notifications…</p>}

            {!loading && !error && !notifications.length && (
                <p>
                    No notifications yet. Updates about your donations, pickups
                    and deliveries will appear here.
                </p>
            )}

            <ul className="space-y-2">
                {notifications.map((item) => {
                    const Icon = icons[item.type] || Bell;

                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                onClick={() => open(item)}
                                className={
                                    "flex w-full items-start gap-3 rounded-xl border p-3 text-left hover:border-emerald-700 " +
                                    (item.read
                                        ? "border-stone-200"
                                        : "border-amber-300 bg-amber-50")
                                }
                            >
                                <span className="shrink-0 rounded-lg bg-[#e6f1da] p-2 text-emerald-950">
                                    <Icon size={20} />
                                </span>
                                <span className="min-w-0 grow">
                                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                                        <strong>
                                            {item.title}
                                            {!item.read && (
                                                <span className="sr-only"> (unread)</span>
                                            )}
                                        </strong>
                                        <span className="text-sm text-stone-600">
                                            {timeAgo(item.createdAt)}
                                        </span>
                                    </span>
                                    <span className="block break-words text-stone-700">
                                        {item.message}
                                    </span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
