// The mark plus the name as live text.
export default function Logo({ light = false, className = "" }) {
    return (
        <span className={`inline-flex items-center gap-2 ${className}`}>
            <img
                src={light ? "/logo-light.svg" : "/logo.svg"}
                alt=""
                width="28"
                height="28"
                className="shrink-0"
            />
            <span className="condensed whitespace-nowrap text-xl font-bold">
                Blanket Run
            </span>
        </span>
    );
}
