import { labels } from "../../hooks/useInventory.js";

const isDate = (date) => !Number.isNaN(date.getTime());

const sameDay = (a, b) => a.toDateString() === b.toDateString();

// "21:04" today, "17 Dec, 21:04" before that.
export const clock = (value) => {
    const date = new Date(value);
    if (!isDate(date)) return "";

    const time = date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });

    return sameDay(date, new Date())
        ? time
        : `${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${time}`;
};

// "Needed today", "Needed tomorrow" or "Needed by Sun 20 Dec".
export const neededBy = (value) => {
    const when = day(value);
    if (!when) return "";
    return ["today", "tomorrow"].includes(when)
        ? `Needed ${when}`
        : `Needed by ${when}`;
};

// Turns "2026-12-18" into "today", "tomorrow" or "Sun 20 Dec".
export const day = (value) => {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00`);
    if (!isDate(date)) return value;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (sameDay(date, new Date())) return "today";
    if (sameDay(date, tomorrow)) return "tomorrow";

    return date
        .toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
        })
        .replace(",", "");
};

export const dateTime = (value) => {
    const date = new Date(value);
    return isDate(date)
        ? date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
        : "—";
};

// "blankets", "blanket", or the centre's own name for a custom item.
export const itemWord = (quantity, itemType, itemName) => {
    if (itemName) return itemName;
    if (quantity === 1) return itemType;
    return labels[itemType]?.toLowerCase() || itemType;
};

export const itemCount = (quantity, itemType, itemName) =>
    `${quantity} ${itemWord(quantity, itemType, itemName)}`;

export const sentenceList = (words) =>
    words.length < 2
        ? words.join("")
        : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
