import { useEffect, useState } from "react";

// The current time, refreshed every `ms`. For display only.
export default function useNow(ms) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), ms);
        return () => window.clearInterval(timer);
    }, [ms]);

    return now;
}
