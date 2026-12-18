import useNow from "./useNow.js";

const URGENT_MINUTES = 5;
const DEFAULT_WINDOW_MS = 30 * 60000;

// How long a claim still has before the items go back to stock.
export default function CountdownStrip({ expiresAt, startedAt }) {
    const now = useNow(15000);
    const end = Date.parse(expiresAt);

    // The API may not send an expiry time.
    if (Number.isNaN(end)) return null;

    const start = Date.parse(startedAt);
    const total = end > start ? end - start : DEFAULT_WINDOW_MS;
    const left = end - now;
    const minutes = Math.ceil(left / 60000);
    const urgent = minutes < URGENT_MINUTES;
    const share = Math.min(100, Math.max(0, (left / total) * 100));

    const text =
        minutes <= 0
            ? "Time is up. Mark it as collected now, or the items go back to stock."
            : urgent
              ? `Collect within ${minutes} min or it goes back to stock`
              : `Collect within ${minutes} min`;

    return (
        <div className="flex flex-col gap-2 border-t border-rule px-5 py-3 @md:flex-row @md:items-center @md:gap-4">
            <div
                aria-hidden="true"
                className="h-1.5 shrink-0 overflow-hidden rounded-control bg-slate-tint @md:w-auto @md:shrink @md:grow"
            >
                <div
                    className={`h-full ${urgent ? "bg-brick" : "bg-night"}`}
                    style={{ width: `${share}%` }}
                />
            </div>
            <p
                className={`text-sm font-semibold tabular-nums ${
                    urgent ? "text-brick" : "text-ink"
                }`}
            >
                {text}
            </p>
        </div>
    );
}
