// "just now", "5 min ago", "2 h ago", "3 days ago"; older than a week shows the date
export const timeAgo = (isoString, now = Date.now()) => {
    const time = new Date(isoString).getTime();

    if (Number.isNaN(time)) {
        return "";
    }

    const seconds = Math.max(0, Math.round((now - time) / 1000));

    if (seconds < 60) return "just now";

    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h ago`;

    const days = Math.round(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;

    return new Date(time).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
    });
};
