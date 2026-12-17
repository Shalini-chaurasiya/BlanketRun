// Status → coloured pill. Colours follow the roadmap (section 4):
// sage = done, amber = waiting, red = attention, grey = closed.
const STATUS_STYLES = {
    available: { label: "Available", className: "bg-sage text-primary" },
    delivered: { label: "Delivered", className: "bg-sage text-primary" },
    received: { label: "Received", className: "bg-sage text-primary" },

    claimed: { label: "Claimed", className: "bg-amber-100 text-amber-800" },
    pickedUp: { label: "Picked up", className: "bg-amber-100 text-amber-800" },
    enRoute: { label: "En route", className: "bg-amber-100 text-amber-800" },

    expired: { label: "Expired", className: "bg-red-100 text-red-700" },
    conflict: { label: "Conflict", className: "bg-red-100 text-red-700" },

    released: { label: "Released", className: "bg-gray-100 text-gray-600" },
    cancelled: { label: "Cancelled", className: "bg-gray-100 text-gray-600" },
    returned: { label: "Returned", className: "bg-gray-100 text-gray-600" }
};

const StatusBadge = ({ status }) => {
    const style = STATUS_STYLES[status] || {
        label: status,
        className: "bg-gray-100 text-gray-600"
    };

    return (
        <span className={`inline-block shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${style.className}`}>
            {style.label}
        </span>
    );
};

export default StatusBadge;
