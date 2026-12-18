import {
    useState,
    useEffect,
    useRef
} from "react";

import toast from "react-hot-toast";

import API from "../services/api.js";


// ================= REQUIREMENTS CUSTOM HOOK =================

export default function useRequirements() {

    // ================= STATES =================

    const [requests, setRequests] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [busy, setBusy] = useState(false);

    // A silent load keeps the current data on screen while it runs
    const [request, setRequest] = useState({ silent: false });

    const loaded = useRef(false);

    const lock = useRef(false);


    // ================= REFRESH REQUIREMENTS =================

    const refresh = () => {

        setLoading(true);

        setError("");

        setRequest({ silent: false });
    };

    const sync = () => {

        setRequest({ silent: true });
    };


    // ================= FETCH REQUIREMENTS =================

    useEffect(() => {

        const controller = new AbortController();

        API.get("/requests", {

            signal: controller.signal
        })

            .then(({ data }) => {

                if (!controller.signal.aborted) {

                    loaded.current = true;

                    setError("");

                    // The index behind this list can lag a moment behind a
                    // save, so never replace a row with an older version.
                    setRequests((current) => {

                        const known = new Map(
                            current.map((row) => [row.requestId, row])
                        );

                        return data.requests.map((row) => {

                            const local = known.get(row.requestId);

                            return local?.version > row.version
                                ? local
                                : row;
                        });
                    });
                }
            })

            .catch((error) => {

                if (
                    !controller.signal.aborted &&
                    !(request.silent && loaded.current)
                ) {

                    setError(
                        error.response?.data?.message ||
                        "Unable to load requirements."
                    );
                }
            })

            .finally(() => {

                if (!controller.signal.aborted) {

                    setLoading(false);
                }
            });


        // Cancel request when component unmounts

        return () => controller.abort();

    }, [request]);


    // ================= SAVE REQUIREMENT =================

    async function save(method, path, body) {

        // Prevent duplicate submissions

        if (lock.current) return false;

        lock.current = true;

        setBusy(true);

        try {

            const { data } = await API[method](
                "/requests" + path,
                body
            );


            // Update requirements in frontend

            setRequests((prev) => [

                data.request,

                ...prev.filter(
                    (request) =>
                        request.requestId !==
                        data.request.requestId
                )
            ]);


            toast.success("Saved successfully");

            return true;

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Save unconfirmed. Check My Requirements."
            );


            // Handle conflicting database updates

            if (error.response?.status === 409) {

                refresh();
            }

            return false;

        } finally {

            lock.current = false;

            setBusy(false);
        }
    }


    // ================= RETURN VALUES =================

    return {

        requests,

        loading,

        error,

        busy,

        refresh,

        sync,

        save
    };
}