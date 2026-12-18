import { CircleAlert } from "lucide-react";

// A page-level error: what happened, and a way to try again.
export default function ErrorNote({ children, onRetry }) {
    return (
        <div
            role="alert"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-panel border border-l-4 border-rule border-l-brick bg-paper px-5 py-4"
        >
            <CircleAlert size={20} aria-hidden="true" className="shrink-0 text-brick" />
            <p className="min-w-0 flex-1 basis-52">{children}</p>
            {onRetry && (
                <button
                    type="button"
                    className="min-h-11 font-semibold text-brick underline underline-offset-4"
                    onClick={onRetry}
                >
                    Retry
                </button>
            )}
        </div>
    );
}
