import {
    useEffect,
    useState
} from "react";

import API from "../services/api.js";


const useTracking = (viewer = true) => {

    const [rows, setRows] = useState([]);

    const [id, select] = useState("");

    const [result, setResult] = useState(null);

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(true);

    const [revision, setRevision] = useState(0);


    // ================= REFRESH JOURNEYS =================

    const refresh = () => {

        setLoading(true);

        setResult(null);

        setError("");

        select("");

        setRevision((previous) => previous + 1);
    };


    // ================= FETCH ACTIVE JOURNEYS =================

    useEffect(() => {

        const abort = new AbortController();


        const fetchJourneys = async () => {

            try {

                const { data } = await API.get(

                    "/tracking/active",

                    {
                        signal: abort.signal,
                        timeout: 12000
                    }
                );


                if (abort.signal.aborted) return;


                setRows(data.rows);

                select(
                    data.rows[0]?.trackingId || ""
                );

                setError("");


            } catch (error) {

                if (abort.signal.aborted) return;


                setRows([]);

                setError(

                    error.response?.data?.message ||

                    "Unable to load journeys"
                );


            } finally {

                if (!abort.signal.aborted) {

                    setLoading(false);
                }
            }
        };


        fetchJourneys();


        return () => abort.abort();

    }, [revision]);


    // ================= FETCH LIVE LOCATION =================

    useEffect(() => {

        if (!viewer || !id) return;


        const abort = new AbortController();

        let timer;

        let expiry;


        const poll = async () => {

            try {

                const { data } = await API.get(

                    `/tracking/${id}`,

                    {
                        signal: abort.signal,
                        timeout: 10000
                    }
                );


                if (abort.signal.aborted) return;


                clearTimeout(expiry);

                setResult(data);

                setError("");


                if (data.location) {

                    const remainingTime = Math.max(

                        0,

                        data.location.expiresAt * 1000 -
                        Date.now()
                    );


                    expiry = setTimeout(

                        () => setResult(null),

                        remainingTime
                    );
                }


            } catch (error) {

                if (abort.signal.aborted) return;


                setResult(null);

                setError(

                    error.response?.data?.message ||

                    "Connection lost. Retrying..."
                );


                if (

                    [401, 403, 404].includes(
                        error.response?.status
                    )

                ) {

                    return;
                }
            }


            timer = setTimeout(
                poll,
                15000
            );
        };


        poll();


        return () => {

            abort.abort();

            clearTimeout(timer);

            clearTimeout(expiry);
        };

    }, [id, viewer, revision]);


    // ================= SELECTED JOURNEY =================

    const selected = rows.find(

        (row) => row.trackingId === id
    );


    const current =

        result?.row?.trackingId === id

            ? result

            : null;


    const choose = (trackingId) => {

        setError("");

        setResult(null);

        select(trackingId);
    };


    return {

        rows,

        row: current?.row || selected,

        location: current?.location,

        loading,

        error,

        refresh,

        choose
    };
};

export default useTracking;