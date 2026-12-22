import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Bell } from "lucide-react";
import API from "../services/api.js";
import { useAuth } from "./AuthContext.jsx";
import NotificationContext from "./notificationStore.js";

const POLL_MS = 30000;
const FOCUS_GAP_MS = 5000;

const announce = (arrived) => {
    const [first] = arrived;

    toast(
        arrived.length === 1
            ? `${first.title}: ${first.message}`
            : `${arrived.length} new notifications`,
        { icon: <Bell size={20} className="shrink-0 text-amber-500" /> },
    );
};

// The only thing dashboards poll: one small query on the user's own
// notifications, and only while the tab is visible. When something new
// arrives, syncKey changes and the open dashboard reloads its data.
export default function NotificationProvider({ children }) {
    const { fetchUser } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);
    const [syncKey, setSyncKey] = useState(0);

    const mounted = useRef(false);
    const loadingNow = useRef(false);
    const lastLoad = useRef(0);
    // undefined until the first successful load
    const latestId = useRef(undefined);
    // Changes on every edit, so an older response cannot undo it
    const edits = useRef(0);

    const load = useCallback(async () => {
        if (loadingNow.current) return;

        loadingNow.current = true;
        lastLoad.current = Date.now();
        const editsAtStart = edits.current;

        try {
            const { data } = await API.get("/notifications");

            if (!mounted.current) return;
            if (!Array.isArray(data.notifications)) {
                throw new Error("The notification response is invalid.");
            }

            const previous = latestId.current;
            latestId.current = data.latestId;

            if (previous !== undefined && data.latestId !== previous) {
                setSyncKey((current) => current + 1);

                const arrived = data.notifications.filter(
                    (item) => !item.read && item.id > (previous || ""),
                );
                if (arrived.length) announce(arrived);
            }

            if (edits.current === editsAtStart) {
                setNotifications(data.notifications);
            }
            setError("");
        } catch (requestError) {
            if (!mounted.current) return;

            // Session ended: let AuthContext sign the user out.
            if (requestError.response?.status === 401) {
                fetchUser();
                return;
            }

            setError(
                requestError.response?.data?.message ||
                "Unable to load notifications. Check your connection.",
            );
        } finally {
            loadingNow.current = false;
            if (mounted.current) setLoading(false);
        }
    }, [fetchUser]);

    useEffect(() => {
        mounted.current = true;

        const visible = () => document.visibilityState === "visible";
        const onTimer = () => {
            if (visible()) load();
        };
        const onFocus = () => {
            if (visible() && Date.now() - lastLoad.current > FOCUS_GAP_MS) {
                load();
            }
        };

        // State only changes after the response arrives, not synchronously.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
        const timer = window.setInterval(onTimer, POLL_MS);
        window.addEventListener("focus", onFocus);
        document.addEventListener("visibilitychange", onFocus);

        return () => {
            mounted.current = false;
            window.clearInterval(timer);
            window.removeEventListener("focus", onFocus);
            document.removeEventListener("visibilitychange", onFocus);
        };
    }, [load]);

    async function saveRead(path, body, shouldMark) {
        edits.current += 1;
        setNotifications((current) =>
            current.map((item) =>
                shouldMark(item) ? { ...item, read: true } : item,
            ),
        );

        try {
            await API.patch(path, body);
        } catch {
            toast.error("Could not mark as read. Please try again.");
            load();
        }
    }

    async function deleteNotifications(id) {
        const cutoff = notifications[0]?.id;
        if (deleting) return;
        if (!cutoff) {
            toast(loading ? "Notifications are loading." : error || "No notifications to delete.");
            return;
        }
        const question = id
            ? "Delete this notification?"
            : "Delete all notifications, including unread and older ones? This cannot be undone.";
        if (!window.confirm(question)) return;

        setDeleting(true);
        try {
            if (id) {
                await API.delete("/notifications/" + encodeURIComponent(id));
            } else {
                await API.delete("/notifications", { params: { upTo: cutoff } });
            }
            edits.current += 1;
            setNotifications(current => current.filter(item => id ? item.id !== id : item.id > cutoff));
            toast.success(id ? "Notification deleted" : "Notifications cleared");
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not delete notifications. Please retry.");
        } finally {
            setDeleting(false);
            load();
        }
    }

    const markRead = (id) =>
        saveRead(`/notifications/${id}/read`, {}, (item) => item.id === id);

    const markAllRead = () => {
        const upTo = notifications[0]?.id;
        if (!upTo) return undefined;

        return saveRead(
            "/notifications/read-all",
            { upTo },
            (item) => item.id <= upTo,
        );
    };

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadCount: notifications.filter((item) => !item.read).length,
                loading,
                error,
                syncKey,
                refresh: load,
                markRead,
                markAllRead,
                deleting,
                deleteNotifications,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
}
