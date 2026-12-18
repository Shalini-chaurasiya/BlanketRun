import { RefreshCw } from "lucide-react";
import Button from "./Button.jsx";
import LiveStamp from "./LiveStamp.jsx";

// Title, one line about the page, when it last loaded, and Refresh.
export default function PageHeader({
    title,
    description,
    source,
    live = false,
    onRefresh,
    refreshDisabled,
}) {
    return (
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
                <h1 className="break-words text-2xl sm:text-3xl">{title}</h1>
                {description && (
                    <p className="mt-1 max-w-[70ch] text-slate">{description}</p>
                )}
            </div>
            {onRefresh && (
                <div className="flex items-center gap-3">
                    {live && <LiveStamp source={source} />}
                    <Button
                        type="button"
                        variant="quiet"
                        icon={RefreshCw}
                        onClick={onRefresh}
                        disabled={refreshDisabled}
                    >
                        Refresh
                    </Button>
                </div>
            )}
        </header>
    );
}
