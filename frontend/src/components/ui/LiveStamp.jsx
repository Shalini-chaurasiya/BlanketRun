import { useEffect, useState } from "react";

// "Updated 12 s ago". The hooks do not expose a load time, so this counts
// from the moment `source` (the loaded rows) last changed.
export default function LiveStamp({ source }) {
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
        const since = Date.now();
        const tick = () => setSeconds(Math.floor((Date.now() - since) / 1000));

        const first = window.setTimeout(tick, 0);
        const timer = window.setInterval(tick, 1000);

        return () => {
            window.clearTimeout(first);
            window.clearInterval(timer);
        };
    }, [source]);

    return (
        <span className="text-sm tabular-nums text-slate">
            {seconds < 60
                ? `Updated ${seconds} s ago`
                : `Updated ${Math.floor(seconds / 60)} min ago`}
        </span>
    );
}
