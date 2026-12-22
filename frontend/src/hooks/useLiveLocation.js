import {
    useEffect,
    useRef,
    useCallback,
    useState
} from "react";

import { useAuth } from "../context/AuthContext.jsx";
import { rememberSession, forgetSession, takeSession } from "./trackingReload.js";
import API from "../services/api.js";


const useLiveLocation = (trackingId) => {

    const [sharing, setSharing] = useState(false);

    const [message, setMessage] = useState("");

    const stopRef = useRef(null);
    const { user: { userId } } = useAuth();


    // ================= AUTOMATIC CLEANUP =================

    useEffect(() => {

        const handleVisibility = () => {

            if (document.hidden) {

                stopRef.current?.();
            }
        };


        const handleLeave = () => {

            stopRef.current?.();
        };


        document.addEventListener(
            "visibilitychange",
            handleVisibility
        );

        window.addEventListener(
            "pagehide",
            handleLeave
        );


        return () => {

            document.removeEventListener(
                "visibilitychange",
                handleVisibility
            );

            window.removeEventListener(
                "pagehide",
                handleLeave
            );

            stopRef.current?.(true);
        };

    }, [trackingId]);


    // ================= START SHARING =================

    const start = useCallback((resumeId) => {

        if (!trackingId || stopRef.current) {
            return;
        }


        if (
            !window.isSecureContext ||
            !navigator.geolocation
        ) {

            setMessage(
                "Location requires HTTPS or localhost."
            );

            return;
        }


        const sessionId = crypto.randomUUID();
        rememberSession(trackingId, sessionId);

        const path = `/tracking/${trackingId}`;

        let stopped = false;

        let timer;

        let sent = false;

        let pending;


        setSharing(true);

        setMessage(
            "Waiting for location permission..."
        );


        // ================= STOP SHARING =================

        const stop = async (

            silent = false,

            reason = "Location sharing stopped."

        ) => {

            if (stopped) return;

            stopped = true;
            forgetSession(sessionId);

            clearTimeout(timer);


            if (!silent) {

                setMessage("Stopping location sharing...");
            }


            try {

                if (pending) {

                    await pending.catch(() => {});
                }


                if (sent) {

                    await API.patch(

                        `${path}/stop`,

                        { sessionId },

                        { timeout: 7000 }
                    );
                }


            } catch {

                reason +=
                    " Removal unconfirmed. The last location expires after 45 seconds.";

            } finally {

                if (stopRef.current === stop) {

                    stopRef.current = null;
                }


                if (!silent) {

                    setSharing(false);

                    setMessage(reason);
                }
            }
        };


        stopRef.current = stop;


        // ================= FETCH GPS LOCATION =================

        const sample = () => {

            if (stopped) return;


            navigator.geolocation.getCurrentPosition(

                async (position) => {

                    if (stopped) return;


                    const {

                        latitude,

                        longitude,

                        accuracy

                    } = position.coords;


                    const body = {

                        sessionId,
                        ...(!sent && resumeId ? { previousSessionId: resumeId } : {}),

                        latitude,

                        longitude,

                        accuracy,

                        capturedAt: Math.trunc(
                            position.timestamp
                        )
                    };


                    const config = {
                        timeout: 8000
                    };


                    try {

                        pending = sent

                            ? API.patch(
                                `${path}/location`,
                                body,
                                config
                            )

                            : API.post(
                                `${path}/start`,
                                body,
                                config
                            );


                        sent = true;

                        await pending;


                        if (stopped) return;


                        setMessage(

                            `Last shared at ${new Date().toLocaleTimeString()} · Accuracy ±${Math.round(accuracy)} m`
                        );


                        // Fetch next location after 15 seconds.

                        timer = setTimeout(
                            sample,
                            15000
                        );


                    } catch (error) {

                        if (!stopped) {

                            stop(

                                false,

                                error.response?.data?.message ||

                                "Location update failed."
                            );
                        }
                    }
                },


                () => {

                    stop(
                        false,
                        "GPS unavailable or permission denied."
                    );
                },


                {
                    enableHighAccuracy: true,
                    maximumAge: 0,
                    timeout: 12000
                }
            );
        };


        sample();
    }, [trackingId]);

    useEffect(() => {
        // Defer until after StrictMode has completed its mount checks.
        const timer = setTimeout(() => {
            const session = takeSession(trackingId, userId);
            if (session && !document.hidden) start(session);
        }, 0);
        return () => clearTimeout(timer);
    }, [start, trackingId, userId]);


    return {

        sharing,

        message,

        start: () => start(),

        stop: () => stopRef.current?.()
    };
};

export default useLiveLocation;