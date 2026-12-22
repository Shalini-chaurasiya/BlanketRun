import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { reloadJourney } from "./trackingReload.js";
import API from "../services/api.js";

const usePickups = (userId) => {
    const [page, go] = useState(() => reloadJourney(userId) ? "Share Location" : "Dashboard");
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

        API.get("/pickups", { signal: controller.signal })
            .then(({ data }) => {
                if (!Array.isArray(data.rows)) {
                    throw new Error("The pickup list response is invalid.");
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
                            "Unable to load pickups.",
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

    async function loadAlternatives(row) {
        const requestId = encodeURIComponent(row.requestId);
        const deliveryId = encodeURIComponent(row.deliveryId);

        try {
            const { data } = await API.get(
                `/pickups/${requestId}/${deliveryId}/alternatives`,
            );
            return Array.isArray(data.requests) ? data.requests : [];
        } catch (requestError) {
            toast.error(
                requestError.response?.data?.message ||
                    "Unable to load alternative shelter requirements.",
            );
            return null;
        }
    }

    async function advance(row, action, body = {}) {
        if (lock.current) return false;

        lock.current = true;
        setBusy(true);

        try {
            const requestId = encodeURIComponent(row.requestId);
            const payload = { ...body, version: row.version };

            if (action === "claim") {
                await API.post(`/pickups/${requestId}/claim`, payload);
            } else {
                const deliveryId = encodeURIComponent(row.deliveryId);
                const path = `/pickups/${requestId}/${deliveryId}/${action}`;
                if (action === "reassign") {
                    await API.post(path, payload);
                } else {
                    await API.patch(path, payload);
                }
            }

            toast.success(
                action === "return"
                    ? "Return request sent; centre confirmation is still required."
                    : action === "reassign"
                      ? "Excess items reassigned successfully."
                      : "Pickup updated successfully",
            );

            const destinations = {
                claim: "My Pickups",
                collect: "Active Deliveries",
                deliver: "Delivery History",
                cancel: "Delivery History",
            };

            if (destinations[action]) {
                go(destinations[action]);
            }

            refresh();
            return true;
        } catch (requestError) {
            toast.error(
                requestError.response?.data?.message ||
                    "Unable to update this pickup.",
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
        page,
        go,
        rows,
        loading,
        error,
        busy,
        refresh,
        sync,
        advance,
        loadAlternatives,
    };
};

export default usePickups;
