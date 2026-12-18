import { CircleX } from "lucide-react";

// Why a claim did not go through, shown inside the docket.
export default function RefusedNote({ children }) {
    return (
        <p
            role="alert"
            className="flex items-start gap-2 rounded-control bg-brick-tint px-3 py-2.5 font-medium text-ink"
        >
            <CircleX size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-brick" />
            <span>{children}</span>
        </p>
    );
}
