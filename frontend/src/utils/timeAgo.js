// "just now", "5 min ago", "3 hr ago", then the date.
export const timeAgo = (value) => {
    const time = Date.parse(value);
    if (Number.isNaN(time)) return "";

    const minutes = Math.floor((Date.now() - time) / 60000);

    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} hr ago`;

    return new Date(time).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
    });
};
