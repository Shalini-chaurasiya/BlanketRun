import StatusChip from "./StatusChip.jsx";
import { neededBy } from "./format.js";

// Where it goes, where it comes from, how urgent it is.
export default function DocketHead({
    as: Heading = "h2",
    title,
    from,
    status,
    statusLabel,
    priority,
    requiredBy,
}) {
    const needed = neededBy(requiredBy);

    return (
        <div>
            <div className="flex flex-wrap-reverse items-start justify-between gap-x-4 gap-y-2">
                <Heading className="min-w-0 flex-1 basis-40 break-words text-xl">
                    {title}
                </Heading>
                <StatusChip status={status} label={statusLabel} />
            </div>
            {from && <p className="mt-1 text-slate">from {from}</p>}
            {(needed || priority) && (
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                    {needed && <span>{needed}</span>}
                    {priority && (
                        <span
                            className={
                                "font-semibold " +
                                (priority === "High" ? "text-brick" : "text-ink")
                            }
                        >
                            {priority} priority
                        </span>
                    )}
                </p>
            )}
        </div>
    );
}
