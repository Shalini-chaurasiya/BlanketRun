import { useEffect, useEffectEvent, useRef } from "react";
import useNotifications from "./useNotifications.js";

const STALE_MS = 60000;

// Calls reload() when a new notification arrives, and when the user comes
// back to the tab after a while. Set pollMs only for data that can change
// without notifying this user. While paused, updates wait until it ends.
export default function useLiveRefresh(
    reload,
    { paused = false, pollMs = 0 } = {},
) {
    const { syncKey } = useNotifications();
    const handledKey = useRef(syncKey);
    const lastReload = useRef(0);

    const run = useEffectEvent(() => {
        lastReload.current = Date.now();
        reload();
    });

    useEffect(() => {
        lastReload.current = Date.now();
    }, []);

    useEffect(() => {
        if (paused || handledKey.current === syncKey) return;

        handledKey.current = syncKey;
        run();
    }, [syncKey, paused]);

    useEffect(() => {
        if (paused) return undefined;

        const runIfOlderThan = (age) => {
            if (
                document.visibilityState === "visible" &&
                Date.now() - lastReload.current >= age
            ) {
                run();
            }
        };
        const onFocus = () => runIfOlderThan(STALE_MS);

        const timer = pollMs
            ? window.setInterval(() => runIfOlderThan(0), pollMs)
            : undefined;
        window.addEventListener("focus", onFocus);
        document.addEventListener("visibilitychange", onFocus);

        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", onFocus);
            document.removeEventListener("visibilitychange", onFocus);
        };
    }, [paused, pollMs]);
}
