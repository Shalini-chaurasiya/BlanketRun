import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { reloadJourney } from "./trackingReload.js";
import API from "../services/api.js";

const EMPTY_STATS = {
    totalDonations: 0,
    scheduledDonations: 0,
    completedDonations: 0,
    cancelledDonations: 0,
    upcomingPickups: 0,
    totalItemsDonated: 0,
};
const STAT_FIELDS = Object.keys(EMPTY_STATS);

const toDonationRow = (donation) => ({
    ...donation,
    id: donation.donationId,
    centre: donation.centreName || "Collection centre",
});

const useDonations = (userId) => {
    const [page, go] = useState(() => reloadJourney(userId) ? "Live Tracking" : "Dashboard");
    const [rows, setRows] = useState([]);
    const [stats, setStats] = useState(EMPTY_STATS);
    const [centres, setCentres] = useState([]);
    const [choice, setChoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [centresLoading, setCentresLoading] = useState(true);
    const [error, setError] = useState("");
    const [centresError, setCentresError] = useState("");
    const [busy, setBusy] = useState(false);
    // A silent load keeps the current data on screen while it runs
    const [request, setRequest] = useState({ silent: false });
    const [centresTick, setCentresTick] = useState(0);
    const loaded = useRef(false);
    const lock = useRef(false);

    function refresh() {
        setError("");
        setCentresError("");
        setLoading(true);
        setCentresLoading(true);
        setRequest({ silent: false });
        setCentresTick((current) => current + 1);
    }

    // Reloads donations only: centres rarely change and cost a full scan
    function sync() {
        setRequest({ silent: true });
    }

    useEffect(() => {
        const controller = new AbortController();

        API.get("/donations", { signal: controller.signal })
            .then(({ data }) => {
                if (!Array.isArray(data.donations)) {
                    throw new Error("The donation list response is invalid.");
                }
                if (
                    !data.stats ||
                    !STAT_FIELDS.every(
                        (field) =>
                            Number.isSafeInteger(data.stats[field]) &&
                            data.stats[field] >= 0,
                    )
                ) {
                    throw new Error("The donation statistics response is invalid.");
                }

                if (!controller.signal.aborted) {
                    loaded.current = true;
                    setError("");
                    setRows(data.donations.map(toDonationRow));
                    setStats(data.stats);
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
                            "Unable to load donations.",
                    );
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [request]);

    useEffect(() => {
        const controller = new AbortController();

        API.get("/donations/centres", { signal: controller.signal })
            .then(({ data }) => {
                if (!Array.isArray(data.centres)) {
                    throw new Error("The collection centre response is invalid.");
                }

                if (!controller.signal.aborted) {
                    setCentres(data.centres);
                }
            })
            .catch((requestError) => {
                if (!controller.signal.aborted) {
                    setCentresError(
                        requestError.response?.data?.message ||
                            requestError.message ||
                            "Unable to load collection centres.",
                    );
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setCentresLoading(false);
            });

        return () => controller.abort();
    }, [centresTick]);

    function choose(mode, centreId) {
        const selectedCentreId = centreId || centres[0]?.id;

        if (!selectedCentreId) {
            toast.error("No collection centres are currently available.");
            return;
        }

        setChoice({ mode, centreId: selectedCentreId });
        go("Schedule");
    }

    async function add(donation) {
        if (lock.current) return false;

        lock.current = true;
        setBusy(true);

        try {
            const { data } = await API.post("/donations", {
                ...donation,
                donationId: donation.donationId || crypto.randomUUID(),
            });

            if (!data.donation) {
                throw new Error("The scheduled donation was not returned.");
            }

            const row = toDonationRow(data.donation);
            setRows((current) => [
                row,
                ...current.filter((item) => item.id !== row.id),
            ]);
            toast.success(data.message || "Donation scheduled successfully");
            go("My Donations");
            sync();
            return true;
        } catch (requestError) {
            toast.error(
                requestError.response?.data?.message ||
                    requestError.message ||
                    "Unable to schedule this donation.",
            );
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    async function cancel(donationId) {
        if (lock.current) return false;

        lock.current = true;
        setBusy(true);

        try {
            const { data } = await API.patch(
                `/donations/${encodeURIComponent(donationId)}/cancel`,
                {},
            );

            setRows((current) =>
                current.map((row) =>
                    row.id === donationId
                        ? { ...row, status: "Cancelled" }
                        : row,
                ),
            );
            toast.success(data.message || "Donation cancelled successfully");
            go("Donation History");
            sync();
            return true;
        } catch (requestError) {
            toast.error(
                requestError.response?.data?.message ||
                    "Unable to cancel this donation.",
            );

            if (requestError.response?.status === 409) refresh();
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return {
        rows,
        stats,
        centres,
        page,
        go,
        add,
        cancel,
        choice,
        choose,
        loading,
        centresLoading,
        error,
        centresError,
        busy,
        refresh,
        sync,
    };
};

export default useDonations;
