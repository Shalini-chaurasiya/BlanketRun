import {
    Ban,
    Bell,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    PackageCheck,
    Repeat,
    Truck,
    TriangleAlert,
    Undo2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useNotifications from "../../hooks/useNotifications.js";
import { timeAgo } from "../../utils/timeAgo.js";
import Button from "../ui/Button.jsx";
import ErrorNote from "../ui/ErrorNote.jsx";
import { LoadingBlocks, Skeleton } from "../ui/Skeleton.jsx";
import { targetFor } from "./notificationTargets.js";

const icons = {
    donation_scheduled: CalendarDays,
    donation_cancelled: Ban,
    donation_received: PackageCheck,
    pickup_claimed: ClipboardList,
    pickup_cancelled: Ban,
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
        <section className="space-y-4" aria-label="Notifications">
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
                <h2 className="text-xl">
                    {unreadCount ? `${unreadCount} unread` : "Recent updates"}
                </h2>
                {unreadCount > 0 && (
                    <Button type="button" variant="quiet" onClick={markAllRead}>
                        Mark all as read
                    </Button>
                )}
            </div>

            {error && <ErrorNote onRetry={refresh}>{error}</ErrorNote>}

            {loading && (
                <LoadingBlocks label="Loading notifications…">
                    <Skeleton className="h-64 rounded-panel" />
                </LoadingBlocks>
            )}

            {!loading && !error && !notifications.length && (
                <p>
                    No notifications yet. Updates about your donations, pickups
                    and deliveries will appear here.
                </p>
            )}

            {notifications.length > 0 && (
                <ul className="divide-y divide-rule overflow-clip rounded-panel border border-rule bg-paper">
                    {notifications.map((item) => {
                        const Icon = icons[item.type] || Bell;

                        return (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    onClick={() => open(item)}
                                    className={
                                        "flex w-full items-start gap-3 border-l-4 px-4 py-3.5 text-left -outline-offset-2 transition-colors hover:bg-frost " +
                                        (item.read
                                            ? "border-l-transparent"
                                            : "border-l-marigold")
                                    }
                                >
                                    <Icon
                                        size={20}
                                        aria-hidden="true"
                                        className={
                                            "mt-0.5 shrink-0 " +
                                            (item.read ? "text-slate" : "text-pine")
                                        }
                                    />
                                    <span className="min-w-0 grow">
                                        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                                            <span
                                                className={
                                                    item.read
                                                        ? "font-medium"
                                                        : "font-bold"
                                                }
                                            >
                                                {item.title}
                                                {!item.read && (
                                                    <span className="sr-only">
                                                        {" "}
                                                        (unread)
                                                    </span>
                                                )}
                                            </span>
                                            <span className="text-sm text-slate">
                                                {timeAgo(item.createdAt)}
                                            </span>
                                        </span>
                                        <span className="block break-words text-slate">
                                            {item.message}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
