export default function SnowToggle({ snowing, onToggle, className = "" }) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className={`inline-flex min-h-11 items-center text-sm text-mist underline underline-offset-4 motion-reduce:hidden ${className}`}
        >
            {snowing ? "Stop the snow" : "Let it snow"}
        </button>
    );
}
