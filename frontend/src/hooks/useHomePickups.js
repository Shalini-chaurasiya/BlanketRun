import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import API from "../services/api.js";

export default function useHomePickups() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    // A silent load keeps the current data on screen while it runs
    const [request, setRequest] = useState({ silent: false });
    const loaded = useRef(false);
    const lock = useRef(false);

    function refresh() {
        setError("");
        setLoading(true);
        setRequest({ silent: false });
    }

    function sync() {
        setRequest({ silent: true });
    }

    useEffect(() => {
        const controller = new AbortController();

        API.get("/home-pickups", { signal: controller.signal })
            .then(({ data }) => {
                if (!Array.isArray(data.rows)) {
                    throw new Error("The home pickup response is invalid.");
                }

                if (!controller.signal.aborted) {
                    loaded.current = true;
                    setError("");
                    setRows(data.rows);
                }
            })
            .catch((requestError) => {
                if (
                    !controller.signal.aborted &&
                    !(request.silent && loaded.current)
                ) {
                    setError(
                        requestError.response?.data?.message ||
                            requestError.message ||
                            "Unable to load home pickups.",
                    );
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [request]);

    async function advance(row, action) {
        if (lock.current) return false;

        lock.current = true;
        setBusy(true);

        try {
            const path = `/home-pickups/${encodeURIComponent(row.donationId)}/${action}`;
            const body = { pickupVersion: row.pickupVersion };

            const { data } =
                action === "claim"
                    ? await API.post(path, body)
                    : await API.patch(path, body);

            toast.success(data.message || "Home pickup updated");
            refresh();
            return true;
        } catch (requestError) {
            toast.error(
                requestError.response?.data?.message ||
                    "Unable to update this home pickup.",
            );

            if (requestError.response?.status === 409) {
                refresh();
            }

            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return {
        rows,
        loading,
        error,
        busy,
        refresh,
        sync,
        advance,
    };
}
