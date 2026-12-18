import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import API from "../services/api.js";

export default function useHomePickups() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [tick, setTick] = useState(0);
    const lock = useRef(false);

    function refresh() {
        setError("");
        setLoading(true);
        setTick((current) => current + 1);
    }

    useEffect(() => {
        const controller = new AbortController();

        API.get("/home-pickups", { signal: controller.signal })
            .then(({ data }) => {
                if (!Array.isArray(data.rows)) {
                    throw new Error("The home pickup response is invalid.");
                }

                if (!controller.signal.aborted) {
                    setRows(data.rows);
                }
            })
            .catch((requestError) => {
                if (!controller.signal.aborted) {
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
    }, [tick]);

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
        advance,
    };
}
