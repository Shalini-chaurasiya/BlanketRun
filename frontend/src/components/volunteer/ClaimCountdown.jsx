import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const URGENT_SECONDS = 5 * 60;
const CLAIM_WINDOW_SECONDS = 30 * 60;

// How long the volunteer still has to collect a claim.
export default function ClaimCountdown({ expiresAt }) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    const expiryMs = Date.parse(expiresAt);

    // Older API versions do not send an expiry time.
    if (Number.isNaN(expiryMs)) return null;

    const remainingSeconds = Math.max(0, Math.ceil((expiryMs - now) / 1000));
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    const isUrgent = remainingSeconds <= URGENT_SECONDS;
    const progress = Math.min(100, Math.max(0, (remainingSeconds / CLAIM_WINDOW_SECONDS) * 100));
    const formatted =
        remainingSeconds <= URGENT_SECONDS
            ? `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
            : `${Math.ceil(remainingSeconds / 60)} min`;

    return (
        <div
            role="timer"
            aria-live={isUrgent ? "polite" : "off"}
            className={
                "rounded-xl border p-3.5 " +
                (isUrgent
                    ? "border-amber-300 bg-amber-50 text-amber-950"
                    : "border-emerald-200 bg-sage/80 text-primary")
            }
        >
            <p className="flex items-center gap-2 text-sm font-semibold">
                <Clock
                    size={18}
                    className={"shrink-0 " + (isUrgent ? "animate-pulse text-amber-700" : "text-secondary")}
                    aria-hidden="true"
                />
                {remainingSeconds > 0 ? (
                    <span className="tabular-nums">
                        Collect within <strong>{formatted}</strong>
                    </span>
                ) : (
                    <span>
                        Time is up. Confirm collection now, or the items go back to stock.
                    </span>
                )}
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                <div
                    className={
                        "h-full rounded-full transition-all duration-1000 ease-linear " +
                        (isUrgent ? "bg-amber-500" : "bg-secondary")
                    }
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
}
