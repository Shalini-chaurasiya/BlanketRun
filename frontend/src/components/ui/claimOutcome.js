import { useState } from "react";
import { useToasterStore } from "react-hot-toast";

// Remembers how the last claim ended, so the page can show it on the docket.
// The pickup hook only returns true or false and puts the server's message in
// a toast, so the message is read from there. Nothing is requested again.
export default function useClaimOutcome(advance) {
    const { toasts } = useToasterStore();
    const [wonRequestId, setWonRequestId] = useState(null);
    const [refusal, setRefusal] = useState(null);

    if (refusal && !refusal.message) {
        const shown = toasts.find(
            (toast) =>
                toast.type === "error" && toast.createdAt >= refusal.startedAt,
        );
        setRefusal(shown ? { ...refusal, message: shown.message } : null);
    }

    async function tracked(row, action, body) {
        if (action !== "claim") return advance(row, action, body);

        const startedAt = Date.now();
        setRefusal(null);

        const ok = await advance(row, action, body);
        if (ok) setWonRequestId(row.requestId);
        else setRefusal({ row, startedAt, message: null });

        return ok;
    }

    return {
        advance: tracked,
        wonRequestId,
        clearWon: () => setWonRequestId(null),
        refusal: refusal?.message ? refusal : null,
        clearRefusal: () => setRefusal(null),
    };
}
