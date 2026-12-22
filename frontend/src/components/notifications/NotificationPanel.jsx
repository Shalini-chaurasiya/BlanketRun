import {
    Ban,
    Bell,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    PackageCheck,
    Repeat,
    TimerOff,
    Trash2,
    Truck,
    TriangleAlert,
    Undo2,
} from "lucide-react";
import { useState } from "react";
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
    const [choosing, setChoosing] = useState(false);
    const {
        notifications,
        unreadCount,
        loading,
        error,
        refresh,
        markRead,
        markAllRead,
        deleting,
        deleteNotifications,
    } = useNotifications();

    function chooseNotification() {
        if (!notifications.length) {
            deleteNotifications();
            return;
        }
        setChoosing(value => !value);
    }

    function open(notification) {
        if (!notification.read) markRead(notification.id);

        const target = targetFor(user.role, notification);
        if (target && go) go(target);
    }

    return (
        <section className={panel} aria-label="Notifications">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">
                    {unreadCount ? `${unreadCount} unread` : "Recent updates"}
                </h2>
                <div className="ml-auto flex flex-wrap gap-2">
                    <button
                        type="button"
                        disabled={deleting}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
                        aria-expanded={choosing && notifications.length > 0}
                        onClick={chooseNotification}
                    >
                        <Trash2 size={16} aria-hidden="true" /> Delete one
                    </button>
                    <button
                        type="button"
                        disabled={deleting}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                        onClick={() => deleteNotifications()}
                    >
                        <Trash2 size={16} aria-hidden="true" /> Delete all
                    </button>
                </div>
                {unreadCount > 0 && (
                    <button
                        type="button"
                        className={linkButton}
                        disabled={deleting}
                        onClick={markAllRead}
                    >
                        Mark all as read
                    </button>
                )}
            </div>

            {choosing && notifications.length > 0 && (
                <label className="mb-4 block text-sm font-semibold">
                    Choose a notification to delete
                    <select
                        className="mt-2 block w-full rounded-lg border border-stone-300 bg-white p-3"
                        value=""
                        disabled={deleting}
                        onChange={event => {
                            const id = event.target.value;
                            if (id) {
                                setChoosing(false);
                                deleteNotifications(id);
                            }
                        }}
                    >
                        <option value="">Select a notification</option>
                        {notifications.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.title} - {item.message}
                            </option>
                        ))}
                    </select>
                </label>
            )}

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
                        <li key={item.id} className="flex flex-col gap-1 sm:flex-row sm:items-center">
                            <button
                                type="button"
                                disabled={deleting}
                                title={go ? undefined : "Mark as read"}
                                onClick={() => open(item)}
                                className={
                                    "flex min-w-0 grow items-start gap-3 rounded-xl border p-3 text-left hover:border-emerald-700 " +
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
                            <button
                                type="button"
                                title="Delete notification"
                                aria-label={"Delete notification: " + item.title}
                                disabled={deleting}
                                onClick={() => deleteNotifications(item.id)}
                                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-end rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 hover:underline sm:self-center disabled:opacity-50"
                            >
                                <Trash2 size={16} aria-hidden="true" /> Delete
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
