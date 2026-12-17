// Need urgency → coloured pill (same style as StatusBadge)
const URGENCY_STYLES = {
    high: { label: "High", className: "bg-red-100 text-red-700" },
    medium: { label: "Medium", className: "bg-amber-100 text-amber-800" },
    low: { label: "Low", className: "bg-gray-100 text-gray-600" }
};

const UrgencyBadge = ({ urgency }) => {
    const style = URGENCY_STYLES[urgency] || URGENCY_STYLES.low;

    return (
        <span className={`inline-block shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${style.className}`}>
            {style.label}
        </span>
    );
};

export default UrgencyBadge;
