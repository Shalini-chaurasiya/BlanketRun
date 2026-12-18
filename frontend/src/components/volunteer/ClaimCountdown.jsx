import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const URGENT_MINUTES = 5;

// How long the volunteer still has to collect a claim.
export default function ClaimCountdown({ expiresAt }) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    const minutes = Math.ceil((Date.parse(expiresAt) - now) / 60000);

    // Older API versions do not send an expiry time.
    if (Number.isNaN(minutes)) return null;

    return (
        <p
            className={
                "flex items-center gap-2 rounded-xl p-3 font-semibold " +
                (minutes > URGENT_MINUTES
                    ? "bg-[#e6f1da] text-emerald-950"
                    : "bg-amber-100 text-amber-900")
            }
        >
            <Clock size={20} className="shrink-0" aria-hidden="true" />
            {minutes > 0
                ? `Collect within ${minutes} min`
                : "Time is up. Confirm collection now, or the items go back to stock."}
        </p>
    );
}
