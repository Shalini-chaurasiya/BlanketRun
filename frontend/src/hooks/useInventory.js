import {
    useState,
    useEffect,
    useRef
} from "react";

import API from "../services/api.js";

import toast from "react-hot-toast";


// ================= ITEM LABELS =================

export const labels = {

    blanket: "Blankets",

    jacket: "Jackets",

    sweater: "Sweaters",

    gloves: "Gloves",

    socks: "Socks"
};

export const getItemLabel = (itemType, itemName) =>
    itemName || labels[itemType] || itemType;


// ================= INVENTORY CUSTOM HOOK =================

export default function useInventory(
    userId,
    navigate,
    setType
) {

    // ================= STATES =================

    const [data, setData] = useState(null);

    const [error, setError] = useState("");

    const [busy, setBusy] = useState(false);

    // A silent load keeps the current data on screen while it runs
    const [request, setRequest] = useState({ silent: false });

    const loaded = useRef(false);

    const lock = useRef(false);


    // ================= FETCH INVENTORY =================

    useEffect(() => {

        const controller = new AbortController();

        API.get("/inventory", {
            signal: controller.signal
        })

            .then(({ data }) => {

                if (!controller.signal.aborted) {

                    loaded.current = true;

                    setError("");

                    setData(data);
                }
            })

            .catch((err) => {

                if (
                    !controller.signal.aborted &&
                    !(request.silent && loaded.current)
                ) {

                    setError(
                        err.response?.data?.message ||
                        "Cannot load stock. Check the API connection."
                    );
                }
            });


        // Cancel request when component unmounts

        return () => controller.abort();

    }, [request, userId]);


    // ================= RELOAD INVENTORY =================

    function reload() {

        setError("");

        setData(null);

        loaded.current = false;

        setRequest({ silent: false });
    }

    function sync() {

        setRequest({ silent: true });
    }


    // ================= SAVE INVENTORY =================

    async function save(
        path,
        body,
        method = "post"
    ) {

        // Prevent duplicate submissions

        if (lock.current) return;

        lock.current = true;

        setBusy(true);

        try {

            const { data } = await API[method](
                "/inventory" + path,
                body
            );

            const state = data.record.status;

            toast.success("Saved successfully");


            // Navigate according to transaction status

            if (state === "Expected") {

                navigate("Donations");

                setType(data.record.mode);

            } else if (state === "Reserved") {

                navigate("Pickups");

            } else {

                navigate("History");
            }


            // Refresh inventory after successful operation

            reload();

        } catch (err) {

            toast.error(
                err.response?.data?.message ||
                "Save unconfirmed. Check history before retrying."
            );


            // Handle stock conflicts

            if (err.response?.status === 409) {

                navigate("Collection");

                reload();
            }

        } finally {

            lock.current = false;

            setBusy(false);
        }
    }


    // ================= FORMAT INVENTORY DATA =================

    const stock = (data?.stock || []).map((item) => ({

        ...item,

        item: getItemLabel(item.itemType, item.itemName),

        available: item.availableQuantity,

        reserved: item.reservedQuantity
    }));


    // ================= TRANSACTION RECORDS =================

    const records = data?.records || [];


    // ================= RETURN VALUES =================

    return {

        stock,

        records,

        loading: !data,

        error,

        busy,

        save,

        reload,

        sync
    };
}